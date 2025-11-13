const mongoose = require('mongoose');

const sampleSchema = new mongoose.Schema({
  sampleId: {
    type: String,
    required: true,
    unique: true
  },
  patientId: {
    type: String,
    required: true
  },
  experimentId: {
    type: String,
    required: true
  },
  sampleType: {
    type: String,
    required: true,
    enum: ['blood', 'tissue', 'dna', 'urine', 'saliva']
  },
  collectionDate: {
    type: Date,
    required: true
  },
  storageLocation: {
    type: String,
    required: true
  },
  temperature: {
    type: String,
    required: true
  },
  volume: {
    type: String,
    required: false
  },
  status: {
    type: String,
    required: true,
    enum: ['stored', 'in_use', 'depleted', 'contaminated'],
    default: 'stored'
  },
  custodyChain: [{
    handler: String,
    action: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  createdBy: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

sampleSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Sample', sampleSchema);