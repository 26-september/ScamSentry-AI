import getpass
import auth_otp

email = input("Registered email: ").strip().lower()
password = getpass.getpass("Enter your registration password: ")

with auth_otp.get_connection() as connection:
    user = connection.execute(
        "SELECT password_hash FROM users WHERE email = ?",
        (email,)
    ).fetchone()

if user:
    try:
        result = auth_otp.password_hash.verify(
            password,
            user["password_hash"]
        )
        print("PASSWORD MATCH:", result)
    except Exception as error:
        print("VERIFICATION ERROR:", type(error).__name__)
else:
    print("Account not found.")