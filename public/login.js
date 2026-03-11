document.getElementById("loginBtn").addEventListener("click", login);

async function login() {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const response = await fetch("/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("loginStart", Date.now());
        window.location.href = "dashboard.html";
    } else {
        document.getElementById("message").innerText = "Login failed";
    }
}