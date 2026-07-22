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

export const getRecommendedJobs = async (user, limit = 6) => {
    let jobs = [];

    if (user?.skills?.length) {
        const userSkills = user.skills.map((skill) => skill.toLowerCase().trim());
        const allJobs = await Job.find({ isActive: true }).select("-createdBy").lean();

        const scoredJobs = allJobs.map((job) => {
            const matchedSkills = [];
            const matchedUserSkills = new Set();
            const jobSkills = job.requiredSkills || [];

            jobSkills.forEach((jobSkill) => {
                const jobSkillLower = jobSkill.toLowerCase();
                userSkills.forEach((userSkill) => {
                    if (jobSkillLower.includes(userSkill) || userSkill.includes(jobSkillLower)) {
                        matchedSkills.push(jobSkill);
                        matchedUserSkills.add(userSkill);
                    }
                });
            });

            const categoryMatched = user.category && user.category === job.category;
            const experienceMatched = user.experience && user.experience === job.experienceRequired;
            const locationMatched = user.location && job.location && job.location.toLowerCase().includes(user.location.toLowerCase());

            return {
                ...job,
                matchedSkills: [...new Set(matchedSkills)], // Remove duplicates
                matchCount: matchedSkills.length,
                categoryMatched: !!categoryMatched,
                experienceMatched: !!experienceMatched,
                locationMatched: !!locationMatched
            };
        });

        jobs = scoredJobs
            .filter((job) => job.matchCount > 0)
            .sort((a, b) => {
                // Priority 1: Match Count (DESC)
                if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
                
                // Priority 2: Featured (DESC)
                if (b.isFeatured !== a.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);

                // Priority 3: Category Match (DESC)
                if (b.categoryMatched !== a.categoryMatched) return Number(b.categoryMatched) - Number(a.categoryMatched);

                // Priority 4: Experience Match (DESC)
                if (b.experienceMatched !== a.experienceMatched) return Number(b.experienceMatched) - Number(a.experienceMatched);

                // Priority 5: Location Match (DESC)
                if (b.locationMatched !== a.locationMatched) return Number(b.locationMatched) - Number(a.locationMatched);

                // Priority 6: Newest Job (DESC)
                return new Date(b.createdAt) - new Date(a.createdAt);
            });
    }

    // Limit first batch
    jobs = jobs.slice(0, limit);

    // If fewer than limit, fill with Featured jobs not already included
    if (jobs.length < limit) {
        const existingIds = jobs.map((job) => job._id.toString());
        
        const featuredJobs = await Job.find({
            isActive: true,
            isFeatured: true,
            _id: { $nin: existingIds },
        })
        .sort({ createdAt: -1 })
        .limit(limit - jobs.length)
        .select("-createdBy")
        .lean();

        jobs.push(...featuredJobs);
    }

    // If still not enough, fill with newest active jobs not already included
    if (jobs.length < limit) {
        const existingIds = jobs.map((job) => job._id.toString());
        
        const newestJobs = await Job.find({
            isActive: true,
            _id: { $nin: existingIds },
        })
        .sort({ createdAt: -1 })
        .limit(limit - jobs.length)
        .select("-createdBy")
        .lean();

        jobs.push(...newestJobs);
    }

    return jobs;
};

export const getJobsWithSmartOrdering = async (user, query) => {
    let allJobs = await query.select("-createdBy").lean();

    if (user?.skills?.length) {
        const userSkills = user.skills.map((skill) => skill.toLowerCase().trim());

        const scoredJobs = allJobs.map((job) => {
            const matchedSkills = [];
            const jobSkills = job.requiredSkills || [];

            jobSkills.forEach((jobSkill) => {
                const jobSkillLower = jobSkill.toLowerCase();
                userSkills.forEach((userSkill) => {
                    if (jobSkillLower.includes(userSkill) || userSkill.includes(jobSkillLower)) {
                        matchedSkills.push(jobSkill);
                    }
                });
            });

            const categoryMatched = user.category && user.category === job.category;
            const experienceMatched = user.experience && user.experience === job.experienceRequired;
            const locationMatched = user.location && job.location && job.location.toLowerCase().includes(user.location.toLowerCase());

            return {
                ...job,
                matchedSkills: [...new Set(matchedSkills)], // Remove duplicates
                matchCount: matchedSkills.length,
                categoryMatched: !!categoryMatched,
                experienceMatched: !!experienceMatched,
                locationMatched: !!locationMatched
            };
        });

        // Separate into Group A (Relevant) and Group B (Non-relevant)
        const groupA = scoredJobs.filter(job => job.matchCount > 0);
        const groupB = scoredJobs.filter(job => job.matchCount === 0);

        // Group A Sorting (Relevant Jobs)
        // 1. Skill Match
        // 2. Featured
        // 3. Category Match
        // 4. Experience Match
        // 5. Location Match
        // 6. Application Count
        // 7. Posted Date
        groupA.sort((a, b) => {
            if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
            
            if (b.isFeatured !== a.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
            if (b.categoryMatched !== a.categoryMatched) return Number(b.categoryMatched) - Number(a.categoryMatched);
            if (b.experienceMatched !== a.experienceMatched) return Number(b.experienceMatched) - Number(a.experienceMatched);
            if (b.locationMatched !== a.locationMatched) return Number(b.locationMatched) - Number(a.locationMatched);
            if ((b.applicationCount || 0) !== (a.applicationCount || 0)) return (b.applicationCount || 0) - (a.applicationCount || 0);

            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        // Group B Sorting (Non-relevant Jobs)
        // 1. Featured
        // 2. Application Count
        // 3. Posted Date
        groupB.sort((a, b) => {
            if (b.isFeatured !== a.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
            if ((b.applicationCount || 0) !== (a.applicationCount || 0)) return (b.applicationCount || 0) - (a.applicationCount || 0);

            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        allJobs = [...groupA, ...groupB];
    } else {
        // Not logged in or no skills
        // 1. Featured jobs
        // 2. Application Count
        // 3. Most recent jobs
        allJobs = allJobs.sort((a, b) => {
            if (b.isFeatured !== a.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
            if ((b.applicationCount || 0) !== (a.applicationCount || 0)) return (b.applicationCount || 0) - (a.applicationCount || 0);

            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }

    return allJobs;
};

const jobService = {
    createJob,
    getJobs,
    getJobById,
    updateJob,
    deleteJob,
    getRecommendedJobs,
    getJobsWithSmartOrdering
};
export default jobService;