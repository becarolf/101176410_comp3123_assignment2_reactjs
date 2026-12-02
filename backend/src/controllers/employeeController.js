const Employee = require("../models/Employee");
const mongoose = require("mongoose");
const { savePicture, deletePicture } = require("../utils/pictureStorage");
const logger = require("../utils/logger");

// create an employee with an optional profile picture
const createEmployee = async (req, res, next) => {
  let picturePath = "";

  try {
    const {
      first_name,
      last_name,
      email,
      position,
      salary,
      date_of_joining,
      department,
    } = req.body;

    // validate and save the uploaded picture if provided by user
    picturePath = await savePicture(req.file);

    const employee = await Employee.create({
      first_name,
      last_name,
      email,
      position,
      salary,
      date_of_joining,
      department,
      profile_picture: picturePath,
      user: req.userId,
    });

    return res.status(201).json({
      message: "Employee created successfully",
      employee,
    });
  } catch (error) {
    // remove the picture if creating the employee failed
    try {
      await deletePicture(picturePath);
    } catch (cleanupError) {
      logger.error("Failed to clean up employee picture", {
        errorType: cleanupError.name,
      });
    }

    next(error);
  }
};

 // get all employees created by the logged-in user
const getAllEmployees = async (req, res, next) => {
  try {
    // find only employees that belong to the logged-in user
    const employees = await Employee.find({
      user: req.userId,
    });

    // return the employee list
    res.status(200).json({
      message: "Employees retrieved successfully",
      employees,
    });
  } catch (error) {
    // pass errors to the error middleware
    next(error);
  }
};


// get an employee by ID
const getEmployeeById = async (req, res, next) => {
  try {
    const { eid } = req.params;

    // check if the employee ID is valid
    if (!mongoose.isObjectIdOrHexString(eid)) {
      return res.status(400).json({
        message: "Invalid employee ID",
      });
    }

    // find the employee belonging to the logged-in user
    const employee = await Employee.findOne({
      _id: eid,
      user: req.userId,
    });

    // check if the employee exists
    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    // return the employee
    res.status(200).json({
      message: "Employee retrieved successfully",
      employee,
    });
  } catch (error) {
    next(error);
  }
};


// update an employee with an optional replacement picture
const updateEmployee = async (req, res, next) => {
  let newPicturePath = "";
  let updateCompleted = false;

  try {
    const { eid } = req.params;

    if (!mongoose.isObjectIdOrHexString(eid)) {
      return res.status(400).json({
        message: "Invalid employee ID",
      });
    }

    // check ownership before saving any uploaded picture
    const existingEmployee = await Employee.findOne({
      _id: eid,
      user: req.userId,
    });

    if (!existingEmployee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    const {
      first_name,
      last_name,
      email,
      position,
      salary,
      date_of_joining,
      department,
    } = req.body;

    const updates = {
      first_name,
      last_name,
      email,
      position,
      salary,
      date_of_joining,
      department,
    };

    // leave the current picture unchanged unless a new file is sent
    if (req.file) {
      newPicturePath = await savePicture(req.file);
      updates.profile_picture = newPicturePath;
    }

    const employee = await Employee.findOneAndUpdate(
      { _id: eid, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    // the employee might have been deleted during the update
    if (!employee) {
      await deletePicture(newPicturePath);
      newPicturePath = "";

      return res.status(404).json({
        message: "Employee not found",
      });
    }

    updateCompleted = true;

    // remove the old picture only after the database update succeeds
    if (newPicturePath) {
      try {
        await deletePicture(existingEmployee.profile_picture);
      } catch (cleanupError) {
        logger.error("Failed to remove old employee picture", {
          errorType: cleanupError.name,
        });
      }
    }

    return res.status(200).json({
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    // remove the new picture if the database update failed
    if (!updateCompleted) {
      try {
        await deletePicture(newPicturePath);
      } catch (cleanupError) {
        logger.error("Failed to clean up employee picture", {
          errorType: cleanupError.name,
        });
      }
    }

    next(error);
  }
};


// delete an employee by ID
const deleteEmployee = async (req, res, next) => {
  try {
    // get employee ID from the query parameter
    const { eid } = req.query;

    // check if the employee ID is valid
    if (!mongoose.isObjectIdOrHexString(eid)) {
      return res.status(400).json({
        message: "Invalid employee ID",
      });
    }

    // delete only if the employee belongs to the logged-in user
    const employee = await Employee.findOneAndDelete({
      _id: eid,
      user: req.userId,
    });

    // check if the employee was found
    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    // remove the stored picture after deleting the employee
    try {
      await deletePicture(employee.profile_picture);
    } catch (cleanupError) {
      logger.error("Failed to remove deleted employee picture", {
        errorType: cleanupError.name,
      });
    }

    // return success without a response body
    res.status(204).send();
  } catch (error) {
    // pass errors to the error middleware
    next(error);
  }
};

// search employees belonging to the authenticated user
const searchEmployees = async (req, res, next) => {
  try {
    const { department, position } = req.query;

    // treat special regex characters as literal text
    const escapeRegex = (text) =>
      text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // always restrict results to the authenticated user
    const filter = { user: req.userId };

    if (department) {
      filter.department = {
        $regex: escapeRegex(department),
        $options: "i",
      };
    }

    if (position) {
      filter.position = {
        $regex: escapeRegex(position),
        $options: "i",
      };
    }

    const employees = await Employee.find(filter);

    res.status(200).json({
      message: "Employees retrieved successfully",
      employees,
    });
  } catch (error) {
    next(error);
  }
};


module.exports = { createEmployee, getAllEmployees, getEmployeeById, updateEmployee, deleteEmployee, searchEmployees };