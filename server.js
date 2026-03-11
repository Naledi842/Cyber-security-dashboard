const jwt = require("jsonwebtoken");
const JWT_SECRET = ("supersecretkey");

const db = require("./database");
const bcrypt = require("bcrypt");

const express = require("express");

const app = express();
const PORT = 3000;

// Parse JSON
app.use(express.json());
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

// Test route
app.get("/", (req, res) => {
    res.send("SecureAuth Lab is running");
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
app.post("/register", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send("All fields are required.");
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            "INSERT INTO users (email, password) VALUES (?, ?)",
            [email, hashedPassword],
            function (err) {
                if (err) {
                    return res.status(400).send("User already exists.");
                }
                res.send("User registered successfully.");
            }
        );
    } catch (error) {
        res.status(500).send("Server error.");
    }
});
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send("All fields are required.");
    }

    db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
        if (err) return res.status(500).send("Server error.");

        if (!user) {
            db.run(
                "INSERT INTO login_logs (email, success) VALUES (?, ?)",
                [email, 0]
            );
            return res.status(400).send("Invalid credentials.");
        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            db.run(
                "INSERT INTO login_logs (user_id, email, success, login_time) VALUES (?, ?, ?, ?)",
                [user.id, email, 0, new Date().toISOString()]
            );
            return res.status(400).send("Invalid credentials.");
        }

        db.run(
            "INSERT INTO login_logs (user_id, email, success, login_time) VALUES (?, ?, ?, ?)",
            [user.id, email, 1, new Date().toISOString()]
        );

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: "1h" }
        );
        res.json({
            message: "Login successful",
            token:token
        });
    });
});
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

app.get("/dashboard", authenticateToken, (req, res) => {
    res.json({
        message: "Welcome to the dashboard!",
        user: req.user
    });
});
app.get("/profile", authenticateToken, (req, res) => {
    res.json({
        email: req.user.email,
        message: "Secure profile data accessed",
        loginTime: new Date()
});
});
app.get("/login-history", authenticateToken, (req, res) => {
    db.all(
        "SELECT * FROM login_logs ORDER BY id DESC",
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json(err);
            }
            res.json(rows);
        }
    
    );
})