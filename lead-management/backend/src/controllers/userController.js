const userService = require('../services/userService');
const { successResponse } = require('../utils/response');

const getAgents = async (req, res, next) => {
  try {
    const agents = await userService.getAgents();
    return successResponse(res, agents, 'Agents fetched');
  } catch (err) {
    next(err);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await userService.getAllUsers();
    return successResponse(res, users, 'Users fetched');
  } catch (err) {
    next(err);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await userService.toggleUserStatus(req.params.id);
    return successResponse(res, user, 'User status updated');
  } catch (err) {
    next(err);
  }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await userService.getDashboardStats(req.user.id, req.user.role);
    return successResponse(res, stats, 'Dashboard stats fetched');
  } catch (err) {
    next(err);
  }
};

module.exports = { getAgents, getAllUsers, toggleUserStatus, getDashboardStats };
