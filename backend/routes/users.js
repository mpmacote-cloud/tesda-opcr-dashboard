const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");
const router = express.Router();
const db = require("../db");
const authenticateToken = require("../middleware/auth");
const authorize = require("../middleware/authorize");

/* ================= GET ALL USERS ================= */
router.get(
  "/",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {

  try {

 let results;

if (req.user.role === "system_admin") {

    [results] = await db.query(`
        SELECT
            id,
            username,
            role,
            operatingUnit,
            focalship,
            status
        FROM users
        ORDER BY id ASC
    `);

} else {

  [results] = await db.query(
`
SELECT
    id,
    username,
    role,
    operatingUnit,
    focalship,
    status
FROM users
WHERE operatingUnit = ?
AND role = 'user'
ORDER BY id ASC
`,
[req.user.operatingUnit]
);

}

    res.json(results);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve users."
    });

  }
});

/* ================= CREATE USER ================= */

router.post(
  "/",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {
    try {
      const {
        username,
        password,
        role,
        operatingUnit,
        focalship
      } = req.body;

// Administrator can only create Users
if (
    req.user.role === "administrator" &&
    role !== "user"
) {
    return res.status(403).json({
        success: false,
        message: "Administrators can only create User accounts."
    });
}

let assignedOperatingUnit = operatingUnit;
let assignedFocalship = focalship;

// System Administrator always has full system scope
if (role === "system_admin") {
  assignedOperatingUnit = "ALL";
  assignedFocalship = "ALL";
}

// Administrator cannot choose another operating unit
if (req.user.role === "administrator") {
  assignedOperatingUnit = req.user.operatingUnit;
}

// Administrator can only assign a focalship
// belonging to their assigned Operating Unit
if (req.user.role === "administrator") {

  if (!focalship) {
    return res.status(400).json({
      success: false,
      message: "Focalship is required."
    });
  }

  const [focalRows] = await db.query(
    `
    SELECT f.id
    FROM focalships f
    INNER JOIN operating_units o
      ON f.operatingUnitId = o.id
    WHERE
      f.status = 'ACTIVE'
      AND o.status = 'ACTIVE'
      AND o.name = ?
      AND (f.name = ? OR f.code = ?)
    LIMIT 1
    `,
    [
      assignedOperatingUnit,
      focalship,
      focalship
    ]
  );

  if (focalRows.length === 0) {
    return res.status(403).json({
      success: false,
      message:
        "The selected focalship does not belong to your assigned Operating Unit."
    });
  }
}


      const hashedPassword = await bcrypt.hash(password, 10);

      const [result] = await db.query(
        `INSERT INTO users
        (username, password, role, OperatingUnit, focalship)
        VALUES (?, ?, ?, ?, ?)`,
       [
  username,
  hashedPassword,
  role,
  assignedOperatingUnit,
  assignedFocalship || null
]
      );

      res.json({
        success: true,
        id: result.insertId
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        success: false,
        message: "Unable to create user."
      });

    }
  }
);

/* ================= UPDATE USER ================= */

router.put(
  "/:id",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {
    try {

     let {
  username,
  password,
  role,
  operatingUnit,
  focalship
} = req.body;

      // Get the user being edited
const [existingUsers] = await db.query(
  "SELECT * FROM users WHERE id = ?",
  [req.params.id]
);

if (existingUsers.length === 0) {
  return res.status(404).json({
    success: false,
    message: "User not found."
  });
}

const existingUser = existingUsers[0];

// Administrator restrictions
if (req.user.role === "administrator") {

  // Administrator can only edit regular Users
  if (existingUser.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "Administrators can only edit User accounts."
    });
  }

  // Administrator can only edit users
  // within their own Operating Unit
  if (existingUser.operatingUnit !== req.user.operatingUnit) {
    return res.status(403).json({
      success: false,
      message: "You can only manage users in your assigned Operating Unit."
    });
  }

  // Administrator cannot change the user's role
  role = "user";

  // Administrator cannot change Operating Unit
  operatingUnit = req.user.operatingUnit;
}

      const hashedPassword = await bcrypt.hash(password, 10);

      await db.query(
        `UPDATE users
         SET
           username=?,
           password=?,
           role=?,
           OperatingUnit=?,
           focalship=?
         WHERE id=?`,
        [
          username,
          hashedPassword,
          role,
          operatingUnit,
          focalship,
          req.params.id
        ]
      );

      res.json({
        success: true
      });

    } catch (err) {

      console.error(err);

      res.status(500).json(err);

    }
  }
);
/* ================= DELETE USER ================= */

router.delete(
  "/:id",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {
    try {

      // Get the user being deleted
      const [existingUsers] = await db.query(
        "SELECT * FROM users WHERE id = ?",
        [req.params.id]
      );

      if (existingUsers.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found."
        });
      }

      const existingUser = existingUsers[0];

      // Administrator restrictions
      if (req.user.role === "administrator") {

        // Administrator can only delete regular Users
        if (existingUser.role !== "user") {
          return res.status(403).json({
            success: false,
            message: "Administrators can only delete User accounts."
          });
        }

        // Administrator can only delete users
        // within their own Operating Unit
        if (existingUser.operatingUnit !== req.user.operatingUnit) {
          return res.status(403).json({
            success: false,
            message:
              "You can only manage users in your assigned Operating Unit."
          });
        }
      }

      await db.query(
        "DELETE FROM users WHERE id = ?",
        [req.params.id]
      );

      res.json({
        success: true
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        success: false,
        message: "Unable to delete user."
      });

    }
  }
);

/* ================= TOGGLE USER STATUS ================= */

router.put(
  "/:id/status",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {

    try {

      // Get the user whose status will be changed
      const [rows] = await db.query(
        "SELECT * FROM users WHERE id=?",
        [req.params.id]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found."
        });
      }

      const existingUser = rows[0];

      // Administrator restrictions
      if (req.user.role === "administrator") {

        // Administrator can only activate/deactivate regular Users
        if (existingUser.role !== "user") {
          return res.status(403).json({
            success: false,
            message:
              "Administrators can only activate or deactivate User accounts."
          });
        }

        // Administrator can only manage users
        // within their own Operating Unit
        if (existingUser.operatingUnit !== req.user.operatingUnit) {
          return res.status(403).json({
            success: false,
            message:
              "You can only manage users in your assigned Operating Unit."
          });
        }
      }

      const newStatus =
        existingUser.status === "ACTIVE"
          ? "INACTIVE"
          : "ACTIVE";

      await db.query(
        "UPDATE users SET status=? WHERE id=?",
        [newStatus, req.params.id]
      );

      res.json({
        success: true,
        status: newStatus
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        success: false,
        message: "Unable to update user status."
      });

    }

  }
);

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;


   const [results] = await db.query(
  `SELECT
      id,
      username,
      password,
      role,
      operatingUnit,
      focalship,
      status
   FROM users
   WHERE username = ?`,
  [username]
);

  

    if (results.length === 0) {
      return res.json({
        success: false,
        message: "Invalid username or password."
      });
    }

   const user = results[0];

const validPassword = await bcrypt.compare(password, user.password);

if (!validPassword) {
  return res.json({
    success: false,
    message: "Invalid username or password."
  });
}

if (user.status !== "ACTIVE") {
  return res.json({
    success: false,
    message: "Your account is currently inactive. Please contact your System Administrator."
  });
}
 const token = jwt.sign(
{
  id: user.id,
  username: user.username,
  role: user.role,
  operatingUnit: user.operatingUnit,
  focalship: user.focalship
},
process.env.JWT_SECRET,
{
  expiresIn: "8h"
}
);

res.json({
  success: true,
  username: user.username,
  role: user.role,
  operatingUnit: user.operatingUnit,
  focalship: user.focalship,
  token
});

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error."
    });
  }
});

module.exports = router;