const { validationResult } = require('express-validator')
const campaignsService = require('./campaignsService')

function mapValidationErrors(req) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const err = new Error('Validation failed')
    err.statusCode = 400
    err.details = errors.array()
    throw err
  }
}

async function list(req, res) {
  mapValidationErrors(req)
  const { q, status } = req.query
  const result = await campaignsService.listCampaigns({ q, status })
  res.json(result)
}

async function create(req, res) {
  mapValidationErrors(req)
  const campaign = await campaignsService.createCampaign({
    userId: req.user._id,
    payload: req.body,
  })
  res.status(201).json({ campaign })
}

async function getById(req, res) {
  mapValidationErrors(req)
  const { id } = req.params
  const campaign = await campaignsService.getCampaignById(id)
  res.json({ campaign })
}

async function join(req, res) {
  mapValidationErrors(req)
  const { campaignId } = req.body
  const campaign = await campaignsService.joinCampaign({
    campaignId,
    userId: req.user._id,
  })
  res.json({ campaign })
}

async function myVolunteerHistory(req, res) {
  const result = await campaignsService.getMyVolunteerHistory(req.user._id)
  res.json(result)
}

module.exports = { list, create, getById, join, myVolunteerHistory }

