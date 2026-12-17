#!/bin/sh
set -eu
# Run as root from Certbot's deploy hook. No private key enters the repository.
smtp_certificate=/etc/postamail/acme/live/postamail-smtp
if [ -f "$smtp_certificate/fullchain.pem" ] && [ -f "$smtp_certificate/privkey.pem" ]; then
    install -d -o root -g postamail -m 750 /etc/postamail/tls
    install -o root -g postamail -m 640 "$smtp_certificate/fullchain.pem" /etc/postamail/tls/fullchain.pem
    install -o root -g postamail -m 640 "$smtp_certificate/privkey.pem" /etc/postamail/tls/privkey.pem
    if systemctl is-active --quiet postamail-mail; then
        systemctl kill --kill-whom=main --signal=HUP postamail-mail.service
    fi
fi
nginx -t
systemctl reload nginx
