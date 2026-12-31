<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
function out($data=[], $code=200){
    http_response_code($code);
    echo json_encode($data,JSON_UNESCAPED_UNICODE);
    exit;
}
function fail($code=400,$error='invalid_data'){out(['error'=>$error],$code);}
set_exception_handler(function($e){
    global $p;
    if(isset($p)&&$p->inTransaction())$p->rollBack();
    error_log('Vafa '.basename($e->getFile()).':'.$e->getLine().' '.$e->getCode());
    if($e->getCode()==='23000')fail(409,'duplicate');
    fail(500,'internal_error');
});
require __DIR__.'/db.php';
function run($sql,...$params){
    global $p;
    $s=$p->prepare($sql);
    $s->execute($params);
    return $s;
}
function rows($sql,...$params){return run($sql,...$params)->fetchAll();}
function one($sql,...$params){return run($sql,...$params)->fetch();}
function field($key,$max=255,$required=true){
    global $b;
    $v=$b[$key]??'';
    if(!is_string($v)||mb_strlen($v)>$max||($required&&trim($v)===''))fail();
    return trim($v);
}
function audit($action,$id){
    global $uid;
    run('INSERT INTO audit_logs(actor_id,action,target_id) VALUES(?,?,?)',$uid,$action,$id);
}
function products($sql,...$args){
    $list=rows($sql,...$args);
    foreach($list as &$item)foreach(['images','attributes','variants'] as $k)$item[$k]=json_decode($item[$k]);
    out($list);
}
$path=parse_url($uri,PHP_URL_PATH);
if(!str_starts_with($path,'/api/v1/'))fail(404);
$route=substr($path,7);
$m=$_SERVER['REQUEST_METHOD'];
if($m!=='GET' && (($_SERVER['HTTP_ORIGIN']??'')!=='https://doodlands.ir'||($_SERVER['HTTP_X_VAFA_CSRF']??'')!=='1'))fail(403,'csrf');
$b=json_decode(file_get_contents('php://input',false,null,0,131072),true)??[];
if(!is_array($b))fail();
$offset=30*max(0,min(100000,(int)($_GET['page']??1)-1));
$limit=" LIMIT 30 OFFSET $offset";
if($route==='/products'&&$m==='GET')products("SELECT p.id,p.name,p.parent_id,p.edition,p.slug,p.brand,p.summary,p.description,p.images,p.attributes,p.variants,p.price,p.discount_price,p.stock,c.name category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.status='published' ORDER BY p.id DESC".$limit);
$cookie=['secure'=>true,'httponly'=>true,'samesite'=>'Lax','path'=>'/'];
$hash=hash('sha256',$_COOKIE['__Host-vafa']??'',true);
function birthDate(){
    $value=field('birth_date',10);
    $date=DateTimeImmutable::createFromFormat('!Y-m-d',$value,new DateTimeZone('UTC'));
    if(!$date||$date->format('Y-m-d')!==$value||$value<'1900-01-01'||$value>gmdate('Y-m-d'))fail(400,'invalid_birth_date');
    return $value;
}
$fields='u.id,u.name,u.email,u.phone,u.role,u.birth_date';
if($m==='POST'&&in_array($route,['/auth/login','/auth/register'],true)){
    $bucket=hash('sha256',$_SERVER['REMOTE_ADDR'].':'.intdiv(time(),60),true);
    run('INSERT INTO login_limits VALUES(?,1,NOW()+INTERVAL 1 MINUTE) ON DUPLICATE KEY UPDATE attempts=attempts+1',$bucket);
    if(one('SELECT attempts FROM login_limits WHERE bucket=?',$bucket)['attempts']>20)fail(429,'rate_limited');
    run('DELETE FROM login_limits WHERE expires_at<NOW() LIMIT 50');
    run('DELETE FROM web_sessions WHERE expires_at<NOW() LIMIT 50');
    $email=strtolower(field('email',254));
    $pass=$b['password']??'';
    if(!is_string($pass)||strlen($pass)>72||str_contains($pass,chr(0)))fail();
    if($route==='/auth/register'){
        if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($pass)<10||$pass!==($b['confirm']??''))fail(400,'invalid_registration');
        run('INSERT INTO users(name,email,phone,password_hash,birth_date) VALUES(?,?,?,?,?)',field('name',120),$email,field('phone',40,false),password_hash($pass,PASSWORD_BCRYPT),birthDate());
    }
    $user=one("SELECT $fields,password_hash FROM users u WHERE email=? OR username=?",$email,$email);
    if(!$user||!password_verify($pass,$user['password_hash']))fail(401,'invalid_credentials');
    unset($user['password_hash']);
    $token=bin2hex(random_bytes(32));
    $ttl=($b['remember']??false)?2592000:43200;
    run("INSERT INTO web_sessions VALUES(?,?,NOW()+INTERVAL $ttl SECOND)",hash('sha256',$token,true),$user['id']);
    run('DELETE FROM web_sessions WHERE digest=?',$hash);
    setcookie('__Host-vafa',$token,$cookie+['expires'=>$ttl===43200?0:time()+$ttl]);
    out($user);
}
if($route==='/auth/forgot-password')fail(503,'recovery_unavailable');
$user=one("SELECT $fields FROM users u JOIN web_sessions s ON s.user_id=u.id WHERE s.digest=? AND expires_at>NOW()",$hash);
if(!$user)fail(401,'unauthorized');
$uid=$user['id'];
$admin=$user['role']==='admin';
if(($route==='/purchase-eligibility'&&$m==='GET')||($route==='/orders'&&$m==='POST')){
    if(!$user['birth_date']||!one('SELECT id FROM users WHERE id=? AND birth_date<=DATE_SUB(UTC_DATE(),INTERVAL 18 YEAR)',$uid))fail(403,'age_restricted');
    if($m==='GET')out(['eligible'=>true]);
}
if($route==='/auth/logout'&&$m==='POST'){
    run('DELETE FROM web_sessions WHERE digest=?',$hash);
    setcookie('__Host-vafa','',$cookie+['expires'=>1]);
    out();
}
if($route==='/me'&&$m==='GET')out($user);
if($route==='/me'&&$m==='PATCH'){
    run('UPDATE users SET birth_date=coalesce(birth_date,?), name=?, phone=? WHERE id=?',empty($b['birth_date'])?null:birthDate(),field('name',120),field('phone',40,false),$uid);
    out(one("SELECT $fields FROM users u WHERE id=?",$uid));
}
if($route==='/me/password'&&$m==='PUT'){
    $new=$b['password']??'';
    if(!is_string($new)||strlen($new)<10||strlen($new)>72||!password_verify($b['previous']??'',one('SELECT password_hash FROM users WHERE id=?',$uid)['password_hash']))fail();
    $p->beginTransaction();
    run('UPDATE users SET password_hash=? WHERE id=?',password_hash($new,PASSWORD_BCRYPT),$uid);
    run('DELETE FROM web_sessions WHERE user_id=?',$uid);
    $p->commit();
    out();
}
if(str_starts_with($route,'/admin/')){
    if(!$admin&&$user['role']!=='seller')fail(403,'forbidden');
    require __DIR__.'/store.php';
    fail(404);
}
if($m==='GET'){
    if($route==='/dashboard')out(one("SELECT count(*) total,count(if(status IN ('pending_payment','paid','processing','shipped'),1,null)) active,count(if(status='delivered',1,null)) completed FROM orders WHERE user_id=?",$uid)+['recent'=>rows('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 5',$uid)]);
    if($route==='/cart')out(rows('SELECT p.id product_id,p.name,p.stock,p.status,i.quantity,coalesce(p.discount_price,p.price) price FROM cart_items i JOIN products p ON p.id=i.product_id WHERE i.user_id=?',$uid));
    if($route==='/wishlist')out(rows("SELECT p.id,p.name,p.slug,p.edition,coalesce(p.discount_price,p.price) price FROM wishlists w JOIN products p ON p.id=w.product_id WHERE w.user_id=? AND p.status='published'".$limit,$uid));
    if($route==='/payments')out(rows('SELECT t.* FROM payments t JOIN orders o ON o.id=t.order_id WHERE o.user_id=? ORDER BY t.id DESC'.$limit,$uid));
    $table=['/addresses'=>'addresses','/orders'=>'orders','/notifications'=>'notifications','/support'=>'support_tickets'][$route]??null;
    if($table)out(rows("SELECT * FROM $table WHERE user_id=? ORDER BY id DESC".$limit,$uid));
    if(preg_match('~^/orders/(\d+)$~',$route,$a)){
        $order=one('SELECT o.*,s.tracking FROM orders o LEFT JOIN shipments s ON s.order_id=o.id WHERE o.id=? AND o.user_id=?',$a[1],$uid);
        if(!$order)fail(404);
        out($order+['items'=>rows('SELECT * FROM order_items WHERE order_id=?',$a[1]),'history'=>rows('SELECT status,created_at FROM order_status_history WHERE order_id=? ORDER BY id',$a[1]),'gateway_enabled'=>false]);
    }
}
if($m==='POST'&&$route==='/support'){
    run('INSERT INTO support_tickets(user_id,subject,message) VALUES(?,?,?)',$uid,field('subject',160),field('message',5000));out();
}
if($m==='POST'&&$route==='/addresses'){
    run('INSERT INTO addresses(user_id,label,recipient,address) VALUES(?,?,?,?)',$uid,field('label'),field('recipient'),field('address',1500));out();
}
if(preg_match('~^/(addresses|cart|wishlist|notifications)/(\d+)$~',$route,$a)){
    $id=$a[2];
    switch($m.$a[1]){
        case 'PUTaddresses':run('UPDATE addresses SET label=?,recipient=?,address=? WHERE id=? AND user_id=?',field('label'),field('recipient'),field('address',1500),$id,$uid);break;
        case 'DELETEaddresses':run('DELETE FROM addresses WHERE id=? AND user_id=?',$id,$uid);break;
        case 'PATCHnotifications':run('UPDATE notifications SET read_at=NOW() WHERE id=? AND user_id=?',$id,$uid);break;
        case 'PUTwishlist':run("INSERT IGNORE INTO wishlists SELECT ?,id FROM products WHERE id=? AND status='published'",$uid,$id);break;
        case 'DELETEwishlist':run('DELETE FROM wishlists WHERE product_id=? AND user_id=?',$id,$uid);break;
        case 'PUTcart':
            $q=$b['quantity']??null;
            if(!is_int($q)||$q<0||$q>99)fail();
            if(!$q)run('DELETE FROM cart_items WHERE user_id=? AND product_id=?',$uid,$id);
            else{
                if(!one("SELECT id FROM products WHERE id=? AND stock>=? AND status='published'",$id,$q))fail(409,'stock_unavailable');
                run('INSERT INTO cart_items VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)',$uid,$id,$q);
            }
            break;
        default:fail(405);
    }
    out();
}
if($m==='POST'&&$route==='/orders')require __DIR__.'/checkout.php';
fail(404);
