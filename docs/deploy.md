# Putting PowerPlay online

One Oracle Cloud Always Free ARM server runs everything with Docker Compose. Caddy gets the HTTPS
certificate, and a free DuckDNS name points at the server.

## 1. Server (Oracle Cloud)
1. Sign up at oracle.com/cloud/free. Enter card details only on Oracle's own page.
   Choose a home region near you (Mumbai or Hyderabad); it cannot be changed later.
2. Compute > Instances > Create: image Ubuntu, shape VM.Standard.A1.Flex (Ampere), 2 OCPU, 12 GB.
   Download the private SSH key when offered.
3. In the server's network (VCN > security list) add two ingress rules: source 0.0.0.0/0, TCP, ports 80 and 443.

## 2. Name
At duckdns.org, sign in, add a name and set its IP to the server's public IP.

## 3. Install
    chmod 600 ~/Downloads/your-key.key
    ssh -i ~/Downloads/your-key.key ubuntu@SERVER_IP
    git clone https://github.com/sharatrk07/boundary-wear.git
    cd boundary-wear
    bash deploy/setup.sh

## 4. Admin and payments
- Register on the site with a long password you use nowhere else, then on the server:
  `bash deploy/make-admin.sh you@example.com`
- In Razorpay (test mode) add a webhook for `https://YOUR_NAME.duckdns.org/api/v1/payments/razorpay/webhook`
  with the same new secret you typed during setup.

## Later
- New release: `git pull && bash deploy/setup.sh`
- Backup now: `sudo bash deploy/backup.sh`. Copy `~/backups` off the server now and then.
- Logs: `sudo docker compose -f deploy/compose.prod.yml logs --tail 50 store-service`

## Try it on your own computer first
    bash deploy/rehearse.sh

## Public trial from your own computer
Needs zrok enabled and Razorpay test keys in `infra/compose/.env`.

    bash deploy/trial.sh

The address stays the same. In Razorpay (test mode) add a webhook for the printed address with the copied
secret, events `payment.captured` and `order.paid`. The site is up only while this computer is awake and
Docker is running. `bash deploy/trial.sh stop` closes the link; `docker compose up -d` brings back the
development copy.

## Version 2: future improvements
- Ratings, comments and feedback on products.
- Personal recommendations in a bar at the top of the home page ("Your Recommendations" or "Your Choices"),
  based on what the user picks.
- More realistic 3D animation and faces: better shape for the thighs and legs, properly aligned fingers,
  and straight, smart hairstyles.

Also planned for version 2: live scores with match details, and team themes.
