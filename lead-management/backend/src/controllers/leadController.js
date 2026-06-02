const leadService = require('../services/leadService');
const { getActivityLogs } = require('../services/activityService');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');

const createLead = async (req, res, next) => {
  try {
    const lead = await leadService.createLead({
      ...req.body,
      createdBy: req.user.id,
    });
    return successResponse(res, lead, 'Lead created and auto-assigned', 201);
  } catch (err) {
    next(err);
  }
};

const getLeads = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 10, search = '',
      status, source, sortBy, sortOrder,
    } = req.query;

    const result = await leadService.getLeads({
      page: parseInt(page),
      limit: Math.min(parseInt(limit), 100),
      search,
      status,
      source,
      sortBy,
      sortOrder,
      userId: req.user.id,
      userRole: req.user.role,
    });

    return paginatedResponse(res, result.leads, result.total, result.page, result.limit);
  } catch (err) {
    next(err);
  }
};

const getLeadById = async (req, res, next) => {
  try {
    const lead = await leadService.getLeadById(req.params.id, req.user.id, req.user.role);
    return successResponse(res, lead, 'Lead fetched');
  } catch (err) {
    next(err);
  }
};

const updateLead = async (req, res, next) => {
  try {
    const lead = await leadService.updateLead(req.params.id, req.body, req.user.id, req.user.role);
    return successResponse(res, lead, 'Lead updated');
  } catch (err) {
    next(err);
  }
};

const deleteLead = async (req, res, next) => {
  try {
    await leadService.deleteLead(req.params.id, req.user.id, req.user.role);
    return successResponse(res, null, 'Lead deleted');
  } catch (err) {
    next(err);
  }
};

const reassignLead = async (req, res, next) => {
  try {
    const { agentId } = req.body;
    if (!agentId) return errorResponse(res, 'agentId is required', 400);
    const lead = await leadService.reassignLead(req.params.id, agentId, req.user.id);
    return successResponse(res, lead, 'Lead reassigned');
  } catch (err) {
    next(err);
  }
};

const getLeadActivity = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await getActivityLogs(req.params.id, { page: parseInt(page), limit: parseInt(limit) });
    return paginatedResponse(res, result.logs, result.total, result.page, result.limit);
  } catch (err) {
    next(err);
  }
};

module.exports = { createLead, getLeads, getLeadById, updateLead, deleteLead, reassignLead, getLeadActivity };
