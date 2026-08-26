const express = require("express");
const router = express.Router();
const db = require("../db");
const authenticateToken = require("../middleware/auth");
const authorize = require("../middleware/authorize");

/* ================= GET ALL ================= */

router.get("/", authenticateToken, async (req, res) => {
  try {

    let sql = "";
    let params = [];

    // SYSTEM ADMINISTRATOR
    if (req.user.role === "system_admin") {

      sql = `
        SELECT *
        FROM opcr_records
        ORDER BY year DESC
      `;

    }

    // ADMINISTRATOR
    else if (req.user.role === "administrator") {

      sql = `
        SELECT *
        FROM opcr_records
        WHERE operatingUnit = ?
        ORDER BY year DESC
      `;

      params = [req.user.operatingUnit];

    }

    // USER
    else if (req.user.role === "user") {

      sql = `
        SELECT *
        FROM opcr_records
        WHERE operatingUnit = ?
        AND focalPerson = ?
        ORDER BY year DESC
      `;

      params = [
        req.user.operatingUnit,
        req.user.focalship
      ];

    }

    else {

      return res.status(403).json({
        success: false,
        message: "Unauthorized role."
      });

    }

    const [results] = await db.query(sql, params);

    res.json(results);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      message: err.message
    });

  }
});

/* ================= CREATE ================= */

router.post("/", authenticateToken, async (req, res) => {
  try {

    let {
      year,
      operatingUnit,
      pap,
      kpi,
      target,
      accomplishment,
      timeline,
      focalPerson
    } = req.body;

    // Only System Administrator and Administrator
    // can create OPCR/PAP/KPI records
    if (
      req.user.role !== "system_admin" &&
      req.user.role !== "administrator"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to create OPCR/PAP/KPI records."
      });
    }

    // ADMINISTRATOR restrictions
    if (req.user.role === "administrator") {

      // Administrator cannot choose another Operating Unit
      operatingUnit = req.user.operatingUnit;

      // Focal Person is required
      if (!focalPerson) {
        return res.status(400).json({
          success: false,
          message: "Focal Person is required."
        });
      }

      // Verify that the selected Focal Person
      // belongs to the Administrator's Operating Unit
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
          operatingUnit,
          focalPerson,
          focalPerson
        ]
      );

      if (focalRows.length === 0) {
        return res.status(403).json({
          success: false,
          message:
            "The selected Focal Person does not belong to your assigned Operating Unit."
        });
      }
    }

    const [result] = await db.query(
      `INSERT INTO opcr_records
      (
        year,
        operatingUnit,
        pap,
        kpi,
        target,
        accomplishment,
        timeline,
        focalPerson
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        year,
        operatingUnit,
        pap,
        kpi,
        target,
        accomplishment,
        timeline,
        focalPerson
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
      message: err.message
    });

  }
});

/* ================= UPDATE ================= */

router.put(
  "/:id",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {
    try {

      const id = req.params.id;

      let {
        year,
        operatingUnit,
        pap,
        kpi,
        target,
        accomplishment,
        timeline,
        focalPerson
      } = req.body;

      // Get the existing OPCR record
      const [existingRecords] = await db.query(
        "SELECT * FROM opcr_records WHERE id = ?",
        [id]
      );

      if (existingRecords.length === 0) {
        return res.status(404).json({
          success: false,
          message: "OPCR record not found."
        });
      }

      const existingRecord = existingRecords[0];

      // Administrator restrictions
      if (req.user.role === "administrator") {

        // Administrator can only edit records
        // belonging to their assigned Operating Unit
        if (
          existingRecord.operatingUnit !==
          req.user.operatingUnit
        ) {
          return res.status(403).json({
            success: false,
            message:
              "You can only edit OPCR records in your assigned Operating Unit."
          });
        }

        // Administrator cannot move the record
        // to another Operating Unit
        operatingUnit = req.user.operatingUnit;

        // Focal Person is required
        if (!focalPerson) {
          return res.status(400).json({
            success: false,
            message: "Focal Person is required."
          });
        }

        // Verify that the Focal Person belongs
        // to the Administrator's Operating Unit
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
            operatingUnit,
            focalPerson,
            focalPerson
          ]
        );

        if (focalRows.length === 0) {
          return res.status(403).json({
            success: false,
            message:
              "The selected Focal Person does not belong to your assigned Operating Unit."
          });
        }
      }

      await db.query(
        `UPDATE opcr_records
        SET
          year=?,
          operatingUnit=?,
          pap=?,
          kpi=?,
          target=?,
          accomplishment=?,
          timeline=?,
          focalPerson=?
        WHERE id=?`,
        [
          year,
          operatingUnit,
          pap,
          kpi,
          target,
          accomplishment,
          timeline,
          focalPerson,
          id
        ]
      );

      res.json({
        success: true
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        success: false,
        message: "Unable to update OPCR record."
      });

    }
  }
);

/* ================= DELETE ================= */

router.delete(
  "/:id",
  authenticateToken,
  authorize("system_admin", "administrator"),
  async (req, res) => {
    try {

      const id = req.params.id;

      // Get the OPCR record before deleting
      const [existingRecords] = await db.query(
        "SELECT * FROM opcr_records WHERE id = ?",
        [id]
      );

      if (existingRecords.length === 0) {
        return res.status(404).json({
          success: false,
          message: "OPCR record not found."
        });
      }

      const existingRecord = existingRecords[0];

      // Administrator restrictions
      if (req.user.role === "administrator") {

        // Administrator can only delete records
        // belonging to their assigned Operating Unit
        if (
          existingRecord.operatingUnit !==
          req.user.operatingUnit
        ) {
          return res.status(403).json({
            success: false,
            message:
              "You can only delete OPCR records in your assigned Operating Unit."
          });
        }
      }

      await db.query(
        "DELETE FROM opcr_records WHERE id=?",
        [id]
      );

      res.json({
        success: true
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        success: false,
        message: "Unable to delete OPCR record."
      });

    }
  }
);

module.exports = router;