<?php
ini_set('display_errors','0');
$dir=dirname(__DIR__).'/vafa-web-current';
$uri=$_SERVER['REQUEST_URI'];
if(!preg_match('~^/(?!/)[^\x00-\x20]*$~D',$uri)){http_response_code(400);exit;}
if(str_starts_with($uri,'/api/')){require dirname(__DIR__).'/vafa-api.php';exit;}
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'])){http_response_code(405);exit;}
function connected($socket){
    $s=@stream_socket_client("unix://".$socket,$e,$m,1);
    if(!$s)return false;
    fclose($s);
    return true;
}
$socket=$dir.'/site.sock';
if(!connected($socket)){
    $lock=fopen($dir.'/start.lock','c');
    flock($lock,LOCK_EX);
    if(!connected($socket)){
        @unlink($socket);
        chdir($dir);
        exec('nohup /opt/alt/alt-nodejs22/root/usr/bin/node --disable-wasm-trap-handler site.cjs >site.log 2>&1 </dev/null &');
        for($i=0;$i<50&&!connected($socket);$i++)usleep(100000);
    }
    fclose($lock);
}
$c=curl_init('http://localhost'.$uri);
$headers=['Host: doodlands.ir','X-Forwarded-Proto: https'];
foreach(['Accept','Accept-Language','Cookie','RSC','Next-Router-State-Tree','Next-Router-Prefetch','Next-Url','If-None-Match'] as $key){
    $value=$_SERVER['HTTP_'.strtoupper(str_replace('-','_',$key))]??null;
    if($value!==null)$headers[]="$key: $value";
}
curl_setopt_array($c,[CURLOPT_UNIX_SOCKET_PATH=>$socket,CURLOPT_HTTPHEADER=>$headers,CURLOPT_TIMEOUT=>25,CURLOPT_NOBODY=>$_SERVER['REQUEST_METHOD']==='HEAD',CURLOPT_HEADERFUNCTION=>function($c,$line){
    if(preg_match('~^HTTP/\S+ (\d+)~',$line,$m))http_response_code((int)$m[1]);
    if(preg_match('/^(content-type|cache-control|vary|location|set-cookie|etag|content-disposition|content-security-policy):/i',$line))header(trim($line),false);
    return strlen($line);
}]);
if(!curl_exec($c)&&!headers_sent())http_response_code(502);
