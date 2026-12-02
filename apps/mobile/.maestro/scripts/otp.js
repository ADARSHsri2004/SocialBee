// Reads the newest OTP email from Mailpit (docker compose) so the sign-up flow runs without a human.
var res = http.get('http://localhost:8025/api/v1/messages?limit=1');
output.otp = /(\d{6})/.exec(JSON.parse(res.body).messages[0].Subject)[1];
