<?php
$key=$_SERVER['HTTP_IDEMPOTENCY_KEY']??'';
if(!preg_match('/^[a-zA-Z0-9_-]{8,128}$/D',$key))fail();
$p->beginTransaction();
one('SELECT id FROM users WHERE id=? FOR UPDATE',$uid);
$prev=one('SELECT id FROM orders WHERE user_id=? AND idem=?',$uid,$key);
if($prev){$p->commit();out($prev);}
$address=one('SELECT recipient,address FROM addresses WHERE id=? AND user_id=?',$b['address_id']??0,$uid);
if(!$address)fail();
$cart=rows("SELECT i.quantity,p.id,p.seller_id,p.name,p.stock,p.status,coalesce(p.discount_price,p.price) price FROM cart_items i JOIN products p ON p.id=i.product_id WHERE i.user_id=? ORDER BY p.id FOR UPDATE",$uid);
if(!$cart)fail(409,'cart_unavailable');
$code=strtoupper(field('coupon',60,false));
$rate=0;
if($code!==''){
    $coupon=one('SELECT * FROM discounts WHERE code=? AND active=1 AND uses<max_uses FOR UPDATE',$code);
    if(!$coupon)fail(409,'invalid_coupon');
    $rate=$coupon['percent'];
    run('UPDATE discounts SET uses=uses+1 WHERE id=?',$coupon['id']);
}
run('INSERT INTO orders(user_id,idem,address_id,shipping_address,coupon_code) VALUES(?,?,?,?,?)',$uid,$key,$b['address_id'],implode(' — ',$address),$code);
$id=(int)$p->lastInsertId();
$total=$discount=0;
foreach($cart as $item){
    $q=$item['quantity'];
    if($item['status']!=='published'||$item['stock']<$q)fail(409,'cart_unavailable');
    $amount=$q*$item['price'];
    $off=intdiv($amount*$rate,100);
    $total+=$amount-$off;$discount+=$off;
    run('UPDATE products SET stock=stock-? WHERE id=?',$q,$item['id']);
    run('INSERT INTO order_items(order_id,product_id,seller_id,name,quantity,price,line_discount) VALUES(?,?,?,?,?,?,?)',$id,$item['id'],$item['seller_id'],$item['name'],$q,$item['price'],$off);
}
run('UPDATE orders SET total=?,discount_amount=? WHERE id=?',$total,$discount,$id);
run("INSERT INTO order_status_history(order_id,actor_id,status) VALUES(?,?,'pending_payment')",$id,$uid);
run('DELETE FROM cart_items WHERE user_id=?',$uid);
run('INSERT INTO notifications(user_id,message) VALUES(?,?)',$uid,"سفارش $id ثبت شد");
audit('order.created',$id);
$p->commit();out(['id'=>$id],201);
