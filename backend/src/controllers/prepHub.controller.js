import PrepHubProgress from '../models/PrepHubProgress.js';
import {
  PREP_HUB_CATEGORIES,
  LEARNING_PATHS,
  getCategoryById,
  findTopicById,
  getCategoryTopics
} from '../config/prepHubCatalog.js';

const buildCategorySummary = (category, completedSet) => {
  const topics = getCategoryTopics(category);
  const totalTopics = topics.length;
  const completedCount = topics.filter((t) => completedSet.has(t.id)).length;
  const pendingCount = totalTopics - completedCount;
  const totalMinutes = topics.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
  const completedMinutes = topics
    .filter((t) => completedSet.has(t.id))
    .reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);

  const pathBreakdown = LEARNING_PATHS.reduce((acc, path) => {
    const pathTopics = topics.filter((t) => t.difficulty === path);
    const pathDone = pathTopics.filter((t) => completedSet.has(t.id)).length;
    acc[path] = {
      total: pathTopics.length,
      completed: pathDone,
      pending: pathTopics.length - pathDone
    };
    return acc;
  }, {});

  const nextPendingTopic = topics.find((t) => !completedSet.has(t.id)) || topics[0] || null;

  return {
    id: category.id,
    title: category.title,
    shortTitle: category.shortTitle,
    catalogCategory: category.catalogCategory,
    iconName: category.iconName,
    accent: category.accent,
    description: category.description,
    moduleCount: category.modules.length,
    totalTopics,
    completedTopics: completedCount,
    pendingTopics: pendingCount,
    progressPercentage: totalTopics ? Math.round((completedCount / totalTopics) * 100) : 0,
    totalMinutes,
    remainingMinutes: Math.max(0, totalMinutes - completedMinutes),
    pathBreakdown,
    nextTopicId: nextPendingTopic?.id || null,
    nextTopicTitle: nextPendingTopic?.title || null
  };
};

const getOrCreateProgress = async (userId) => {
  let progress = await PrepHubProgress.findOne({ userId });
  if (!progress) {
    progress = await PrepHubProgress.create({ userId, completedTopics: [] });
  }
  return progress;
};

/**
 * GET /api/prep-hub/overview
 */
export const getPrepHubOverview = async (req, res, next) => {
  try {
    const progress = await getOrCreateProgress(req.user._id);
    const completedSet = new Set((progress.completedTopics || []).map((item) => item.topicId));

    const categories = PREP_HUB_CATEGORIES.map((category) =>
      buildCategorySummary(category, completedSet)
    );

    const totalTopics = categories.reduce((sum, c) => sum + c.totalTopics, 0);
    const completedTopics = categories.reduce((sum, c) => sum + c.completedTopics, 0);

    // Resolve Continue Learning target: lastVisited if valid & still pending, otherwise lastVisited or first pending topic
    let continueLearning = null;
    if (progress.lastVisited?.topicId) {
      const match = findTopicById(progress.lastVisited.topicId);
      if (match) {
        continueLearning = {
          categoryId: match.category.id,
          categoryTitle: match.category.title,
          moduleTitle: match.module.title,
          topicId: match.topic.id,
          topicTitle: match.topic.title,
          difficulty: match.topic.difficulty,
          estimatedMinutes: match.topic.estimatedMinutes,
          isCompleted: completedSet.has(match.topic.id),
          updatedAt: progress.lastVisited.updatedAt
        };
      }
    }

    if (!continueLearning) {
      const firstCategoryWithPending = categories.find((c) => c.pendingTopics > 0) || categories[0];
      if (firstCategoryWithPending?.nextTopicId) {
        const match = findTopicById(firstCategoryWithPending.nextTopicId);
        if (match) {
          continueLearning = {
            categoryId: match.category.id,
            categoryTitle: match.category.title,
            moduleTitle: match.module.title,
            topicId: match.topic.id,
            topicTitle: match.topic.title,
            difficulty: match.topic.difficulty,
            estimatedMinutes: match.topic.estimatedMinutes,
            isCompleted: completedSet.has(match.topic.id),
            updatedAt: null
          };
        }
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        paths: LEARNING_PATHS,
        overall: {
          totalCategories: categories.length,
          totalTopics,
          completedTopics,
          pendingTopics: totalTopics - completedTopics,
          progressPercentage: totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0
        },
        continueLearning,
        categories
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/prep-hub/categories/:categoryId
 */
export const getPrepHubCategory = async (req, res, next) => {
  try {
    const category = getCategoryById(req.params.categoryId);
    if (!category) {
      return res.status(404).json({
        status: 'error',
        message: 'Prep Hub category not found.'
      });
    }

    const progress = await getOrCreateProgress(req.user._id);
    const completedMap = new Map(
      (progress.completedTopics || []).map((item) => [item.topicId, item.completedAt])
    );
    const completedSet = new Set(completedMap.keys());
    const summary = buildCategorySummary(category, completedSet);

    const modules = category.modules.map((mod) => {
      const topics = mod.topics.map((topic) => ({
        ...topic,
        isCompleted: completedSet.has(topic.id),
        completedAt: completedMap.get(topic.id) || null
      }));
      const completedInMod = topics.filter((t) => t.isCompleted).length;

      return {
        ...mod,
        completedCount: completedInMod,
        totalCount: topics.length,
        estimatedMinutes: topics.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0),
        topics
      };
    });

    const lastVisitedInCategory =
      progress.lastVisited?.categoryId === category.id ? progress.lastVisited.topicId : null;

    return res.status(200).json({
      status: 'success',
      data: {
        summary,
        lastVisitedTopicId: lastVisitedInCategory || summary.nextTopicId,
        modules
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/prep-hub/topics/:topicId/toggle
 */
export const togglePrepHubTopic = async (req, res, next) => {
  try {
    const { topicId } = req.params;
    const match = findTopicById(topicId);
    if (!match) {
      return res.status(404).json({
        status: 'error',
        message: 'Learning topic not found.'
      });
    }

    const progress = await getOrCreateProgress(req.user._id);
    const existingIndex = progress.completedTopics.findIndex((item) => item.topicId === topicId);
    const explicitState = typeof req.body?.completed === 'boolean' ? req.body.completed : null;

    let isCompleted;
    if (explicitState === true) {
      if (existingIndex === -1) {
        progress.completedTopics.push({
          topicId,
          categoryId: match.category.id,
          completedAt: new Date()
        });
      }
      isCompleted = true;
    } else if (explicitState === false) {
      if (existingIndex !== -1) {
        progress.completedTopics.splice(existingIndex, 1);
      }
      isCompleted = false;
    } else {
      if (existingIndex === -1) {
        progress.completedTopics.push({
          topicId,
          categoryId: match.category.id,
          completedAt: new Date()
        });
        isCompleted = true;
      } else {
        progress.completedTopics.splice(existingIndex, 1);
        isCompleted = false;
      }
    }

    progress.lastVisited = {
      categoryId: match.category.id,
      topicId,
      updatedAt: new Date()
    };

    await progress.save();

    const completedSet = new Set(progress.completedTopics.map((item) => item.topicId));
    const categorySummary = buildCategorySummary(match.category, completedSet);

    return res.status(200).json({
      status: 'success',
      data: {
        topicId,
        categoryId: match.category.id,
        isCompleted,
        categorySummary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/prep-hub/topics/:topicId/visit
 */
export const recordPrepHubVisit = async (req, res, next) => {
  try {
    const { topicId } = req.params;
    const match = findTopicById(topicId);
    if (!match) {
      return res.status(404).json({
        status: 'error',
        message: 'Learning topic not found.'
      });
    }

    const progress = await getOrCreateProgress(req.user._id);
    progress.lastVisited = {
      categoryId: match.category.id,
      topicId,
      updatedAt: new Date()
    };
    await progress.save();

    return res.status(200).json({
      status: 'success',
      data: {
        categoryId: match.category.id,
        topicId
      }
    });
  } catch (error) {
    next(error);
  }
};
