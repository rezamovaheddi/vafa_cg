<?php
$scope=$admin?'1':"seller_id=".(int)$uid;
if($route==='/admin/categories'&&$m==='GET')out(rows('SELECT * FROM categories ORDER BY name'));
if($route==='/admin/products'&&$m==='GET'){
    $sort=['stock'=>'stock','price'=>'price'][$_GET['sort']??'']??'id DESC';
    $query='%'.($_GET['q']??'').'%';
    $filter=$_GET['status']??'';
    products("SELECT * FROM products WHERE $scope AND (name LIKE ? OR sku LIKE ?) AND (?='' OR status=?) ORDER BY $sort".$limit,$query,$query,$filter,$filter);
}
if(($route==='/admin/products'&&$m==='POST')||($m==='PUT'&&preg_match('~^/admin/products/(\d+)$~',$route,$a))){
    $id=$m==='PUT'?(int)$a[1]:0;
    $values=['name'=>field('name',180),'sku'=>field('sku',80),'slug'=>field('slug',120)];
    foreach(['summary','description','edition','brand','seo_title','seo_description'] as $k)$values[$k]=field($k,20000,false);
    foreach(['category_id','parent_id','price','stock','discount_price'] as $k){
        $n=$b[$k]??null;
        if($n!==null&&(!is_int($n)||$n<0))fail();
        $values[$k]=$n;
    }
    foreach(['images','attributes','variants'] as $k){
        $data=$b[$k]??[];
        if(!is_array($data)||count($data)>40)fail();
        if($k==='images')foreach($data as $url)if(!is_string($url)||!preg_match('~^(https://|/(?!/))~',$url))fail();
        $values[$k]=json_encode($k==='attributes'?(object)$data:$data);
    }
    $p->beginTransaction();
    if($values['parent_id']&&($values['parent_id']===$id||!one("SELECT id FROM products WHERE $scope AND id=? AND parent_id IS NULL",$values['parent_id'])))fail();
    $set=implode('=?,',array_keys($values)).'=?';
    if($m==='PUT'){
        if(!one("SELECT id FROM products WHERE $scope AND id=? FOR UPDATE",$id))fail(403,'forbidden');
        run("UPDATE products SET $set".($admin?'':",status='draft'")." WHERE id=?",...array_merge(array_values($values),[$id]));
    }else{
        run("INSERT INTO products SET seller_id=?,$set",$uid,...array_values($values));
        $id=(int)$p->lastInsertId();
    }
    audit('product.saved',$id);
    $p->commit();out(['id'=>$id]);
}
if($m==='PATCH'&&preg_match('~^/admin/products/(\d+)/status$~',$route,$a)){
    $status=field('status');
    if(!in_array($status,$admin?['published','rejected','archived','draft','pending']:['pending','draft','archived'],true))fail(403,'forbidden');
    $p->beginTransaction();
    if(!one("SELECT id FROM products WHERE $scope AND id=? FOR UPDATE",$a[1]))fail(403,'forbidden');
    run('UPDATE products SET status=? WHERE id=?',$status,$a[1]);
    audit('product.'.$status,$a[1]);$p->commit();out();
}
if($m==='GET'&&$route==='/admin/orders')out(rows("SELECT o.id,o.status,o.created_at,sum(i.quantity*i.price-i.line_discount) total,sum(i.quantity) units FROM orders o JOIN order_items i ON i.order_id=o.id WHERE $scope GROUP BY o.id,o.status,o.created_at ORDER BY o.id DESC".$limit));
if($m==='GET'&&($route==='/admin/dashboard'||preg_match('~^/admin/products/(\d+)/analytics$~',$route,$a))){
    $id=(int)($a[1]??0);
    if($id&&!one("SELECT id FROM products WHERE $scope AND id=?",$id))fail(403,'forbidden');
    $dates=[$_GET['from']??'1970-01-01',$_GET['to']??gmdate('Y-m-d')];
    $from=" FROM order_items i JOIN orders o ON i.order_id=o.id WHERE $scope AND o.created_at>=? AND o.created_at<DATE_ADD(?,INTERVAL 1 DAY)".($id?" AND product_id=$id":'');
    $sold=$from." AND o.status IN ('paid','processing','shipped','delivered')";
    $sum="coalesce(sum(quantity*price-line_discount),0) revenue,coalesce(sum(quantity),0) units";
    out(one("SELECT count(distinct order_id) orders,count(distinct if(status='pending_payment',order_id,null)) pending,count(distinct if(status='delivered',order_id,null)) completed,count(distinct if(status='refunded',order_id,null)) returned".$from,...$dates)+one("SELECT $sum".$sold,...$dates)+[
        'customers'=>$admin?one("SELECT count(*) n FROM users WHERE role='customer'")['n']:null,
        'inventory'=>one("SELECT count(*) products,coalesce(sum(stock),0) stock FROM products WHERE $scope".($id?" AND id=$id":'')),
        'series'=>rows("SELECT date(o.created_at) day,$sum".$sold.' GROUP BY 1 ORDER BY 1',...$dates),
        'best'=>rows("SELECT min(name) name,$sum".$sold.' GROUP BY product_id ORDER BY units DESC LIMIT 8',...$dates)
    ]);
}
if(!$admin)fail(403,'forbidden');
if($m==='GET'){
    $sql=['users'=>'id,name,email,role,phone,created_at FROM users','payments'=>'* FROM payments','audit'=>'a.*,u.name actor FROM audit_logs a JOIN users u ON a.actor_id=u.id','support'=>'* FROM support_tickets','shipping'=>'order_id AS id,order_id,tracking,created_at FROM shipments','discounts'=>'* FROM discounts'][substr($route,7)]??null;
    if($sql)out(rows("SELECT $sql ORDER BY 1 DESC".$limit));
}
if($m==='POST'&&$route==='/admin/categories'){run('INSERT INTO categories(name) VALUES(?)',field('name',100));out();}
if($m==='PUT'&&$route==='/admin/discounts'){
    run('INSERT INTO discounts(code,`percent`,max_uses,active) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE `percent`=VALUES(`percent`),max_uses=VALUES(max_uses),active=VALUES(active)',strtoupper(field('code',60)),$b['percent'],$b['max_uses'],(int)$b['active']);out();
}
if($m==='PATCH'&&preg_match('~^/admin/users/(\d+)$~',$route,$a)){
    $role=field('role');
    if($uid==$a[1]||!in_array($role,['seller','customer','admin'],true))fail();
    $p->beginTransaction();
    run('UPDATE users SET role=? WHERE id=?',$role,$a[1]);
    run('DELETE FROM web_sessions WHERE user_id=?',$a[1]);
    audit('role.'.$role,$a[1]);$p->commit();out();
}
if($m==='PATCH'&&preg_match('~^/admin/support/(\d+)$~',$route,$a)){
    run("UPDATE support_tickets SET reply=?,status='answered' WHERE id=?",field('reply',5000),$a[1]);out();
}
if($m==='PATCH'&&preg_match('~^/admin/orders/(\d+)$~',$route,$a)){
    $id=$a[1];$status=field('status');
    $p->beginTransaction();
    $order=one('SELECT * FROM orders WHERE id=? FOR UPDATE',$id);
    $allowed=['pending_payment'=>['paid','cancelled'],'paid'=>['processing','refunded'],'processing'=>['shipped','refunded'],'shipped'=>['delivered'],'delivered'=>['refunded']];
    if(!$order||!in_array($status,$allowed[$order['status']]??[],true))fail(409,'invalid_transition');
    if(in_array($status,['paid','refunded'],true)){
        run('INSERT INTO payments(order_id,amount,kind,reference) VALUES(?,?,?,?)',$id,$order['total'],$status==='paid'?'capture':'refund',field('reference',120));
    }
    if($status==='shipped')run('INSERT INTO shipments(order_id,tracking) VALUES(?,?)',$id,field('tracking',120));
    if(in_array($status,['cancelled','refunded'],true))run('UPDATE products p JOIN order_items i ON p.id=i.product_id SET p.stock=p.stock+i.quantity WHERE i.order_id=?',$id);
    run('UPDATE orders SET status=? WHERE id=?',$status,$id);
    run('INSERT INTO order_status_history(order_id,actor_id,status) VALUES(?,?,?)',$id,$uid,$status);
    run('INSERT INTO notifications(user_id,message) VALUES(?,?)',$order['user_id'],"#$id: $status");
    audit('order.'.$status,$id);$p->commit();out();
}
