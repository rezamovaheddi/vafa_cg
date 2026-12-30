package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"log/slog"
	"net"
	"time"

	amqp "github.com/rabbitmq/amqp091-go"
)

const eventQueue = "vafa.events"

type event struct {
	ID      int64  `json:"id"`
	Topic   string `json:"topic"`
	Subject int64  `json:"subject_id"`
	User    int64  `json:"user_id"`
	Message string `json:"message"`
}

func (a *app) events(ctx context.Context) {
	for ctx.Err() == nil {
		if err := a.brokerLoop(ctx); err != nil && ctx.Err() == nil {
			slog.Warn("event worker reconnecting", "error", err)
		}
		a.brokerReady.Store(false)
		select {
		case <-ctx.Done():
			return
		case <-time.After(2 * time.Second):
		}
	}
}

func (a *app) brokerLoop(ctx context.Context) error {
	conn, err := amqp.DialConfig(a.rabbit, amqp.Config{Heartbeat: 5 * time.Second, Dial: amqp.DefaultDial(3 * time.Second), Properties: amqp.Table{"connection_name": "vafa-outbox"}})
	if err != nil {
		return err
	}
	defer conn.Close()
	ch, err := conn.Channel()
	if err != nil {
		return err
	}
	defer ch.Close()
	if _, err = ch.QueueDeclare(eventQueue+".dead", true, false, false, false, nil); err != nil {
		return err
	}
	if _, err = ch.QueueDeclare(eventQueue, true, false, false, false, amqp.Table{"x-queue-type": "quorum", "x-delivery-limit": 5, "x-dead-letter-exchange": "", "x-dead-letter-routing-key": eventQueue + ".dead"}); err != nil {
		return err
	}
	if err = ch.Confirm(false); err != nil {
		return err
	}
	if err = ch.Qos(1, 0, false); err != nil {
		return err
	}
	deliveries, err := ch.Consume(eventQueue, "", false, false, false, false, nil)
	if err != nil {
		return err
	}
	a.brokerReady.Store(true)
	ticker := time.NewTicker(400 * time.Millisecond)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return nil
		case <-ticker.C:
			work, cancel := context.WithTimeout(ctx, 4*time.Second)
			err = a.publish(work, ch)
			cancel()
			if err != nil {
				return err
			}
		case delivery, ok := <-deliveries:
			if !ok {
				return net.ErrClosed
			}
			var event event
			if json.Unmarshal(delivery.Body, &event) != nil || event.ID < 1 {
				_ = delivery.Nack(false, false)
				continue
			}
			work, cancel := context.WithTimeout(ctx, 3*time.Second)
			err = a.consume(work, event)
			cancel()
			if err != nil {
				slog.Warn("event consumption failed", "id", event.ID, "error", err)
				select {
				case <-ctx.Done():
					return nil
				case <-time.After(time.Second):
				}
				_ = delivery.Nack(false, true)
			} else {
				_ = delivery.Ack(false)
			}
		}
	}
}

func (a *app) publish(ctx context.Context, ch *amqp.Channel) error {
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var e event
	err = tx.QueryRowContext(ctx, "SELECT id,topic,subject_id,user_id,message FROM outbox_events WHERE published_at IS NULL ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED").Scan(&e.ID, &e.Topic, &e.Subject, &e.User, &e.Message)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	body, err := json.Marshal(e)
	if err != nil {
		return err
	}
	confirmation, err := ch.PublishWithDeferredConfirmWithContext(ctx, "", eventQueue, false, false, amqp.Publishing{ContentType: "application/json", DeliveryMode: amqp.Persistent, Type: e.Topic, Body: body})
	if err != nil {
		return err
	}
	ack, err := confirmation.WaitContext(ctx)
	if err != nil {
		return err
	}
	if !ack {
		return errors.New("broker rejected event")
	}
	if _, err = tx.ExecContext(ctx, "UPDATE outbox_events SET published_at=now() WHERE id=$1", e.ID); err != nil {
		return err
	}
	return tx.Commit()
}

func (a *app) consume(ctx context.Context, e event) error {
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	result, err := tx.ExecContext(ctx, "INSERT INTO consumed_events(id) VALUES($1) ON CONFLICT DO NOTHING", e.ID)
	if err != nil {
		return err
	}
	if n, _ := result.RowsAffected(); n == 1 && e.Message != "" {
		if _, err = tx.ExecContext(ctx, "INSERT INTO notifications(user_id,event_id,message) VALUES($1,$2,$3)", e.User, e.ID, e.Message); err != nil {
			return err
		}
	}
	return tx.Commit()
}
