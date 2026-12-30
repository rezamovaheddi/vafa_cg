# Vafa on cPanel

This deployment serves the standalone Next.js build of 21da6df with CloudLinux Node 22. The system Passenger registration must stay disabled. PHP forwards frontend requests to a private Unix socket, starting Node on demand under a file lock. The hosting plan must allow PHP exec, background processes, PDO MySQL, mbstring and curl with Unix sockets.

## Layout

- Extract the Next standalone bundle with its public and .next/static directories in ~/vafa-web-current. Put site.cjs beside server.js. Check the Node binary path in index.php when changing hosts.
- Put index.php in public_html and append rules.conf to the existing .htaccess. Preserve cPanel directives. Require HTTPS on the domain.
- Keep db.php, vafa-api.php, checkout.php and store.php in the account home outside public_html. Import schema.sql into a dedicated MariaDB 11 database. This creates tables and does not migrate PostgreSQL rows.
- Set ~/.vafa.env to a single line of the form DATABASE_URL=mysql://USER:URL_ENCODED_PASSWORD@localhost:3306/DATABASE and restrict permissions to 0600. Keep credentials and the separate initial admin login outside Git. Change the initial password after sign-in and remove the bootstrap login file.
- To promote a registered account, use the users screen in /admin. Role changes invalidate existing sessions. Use the exact HTTPS origin configured in vafa-api.php.

## Scope

The cPanel API uses MariaDB and server-side sessions with opaque secure cookies. This deployment does not run the Go service, JWT refresh flow, Redis, RabbitMQ, password recovery email or online payment gateway. Record practice payments manually via admin order transitions. The original PostgreSQL service remains separate.

Verify /fa, /account, /admin, /api/v1/products and the unauthenticated 401 response from /api/v1/me. Check site.log in the private bundle directory for startup errors. Keep source archives and database credentials outside the web root.
