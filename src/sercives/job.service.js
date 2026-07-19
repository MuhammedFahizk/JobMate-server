// services/job.service.js

import Job from "../models/Job.js";


export const createJob = async (payload) => {
    return Job.create(payload);
};

export const getJobs = async (filter = {}) => {
    return Job.find(filter)
        .sort({ createdAt: -1 });
};

export const getJobById = async (id) => {
    return Job.findById(id);
};

export const updateJob = async (id, data) => {
    return Job.findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
    });
};

export const deleteJob = async (id) => {
    return Job.findByIdAndDelete(id);
};

const jobService = {
    createJob,
    getJobs,
    getJobById,
    updateJob,
    deleteJob
};
export default jobService;