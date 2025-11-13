const express = require('express');
const db = require('../database/init');
const { authenticateToken } = require('../middleware/auth');
const { validateTravelPlan } = require('../middleware/validation');

const router = express.Router();

// Generate travel plan
router.post('/generate', authenticateToken, validateTravelPlan, async (req, res) => {
  try {
    const {
      destination,
      startDate,
      days,
      travelers,
      budget,
      preferences,
      additionalRequirements
    } = req.body;

    // Mock AI travel plan generation
    // In a real implementation, this would call the DeepSeek API
    const mockTravelPlan = generateMockTravelPlan({
      destination,
      startDate,
      days,
      travelers,
      budget,
      preferences,
      additionalRequirements
    });

    res.json(mockTravelPlan);
  } catch (error) {
    console.error('Travel plan generation error:', error);
    res.status(500).json({
      error: 'Failed to generate travel plan',
      message: 'An error occurred while generating your travel plan'
    });
  }
});

// Save travel plan
router.post('/save', authenticateToken, async (req, res) => {
  try {
    const planData = req.body;
    const userId = req.user.id;
    console.log('Received travel plan data:', req.body);
    if (!planData || !planData.destination) {
      return res.status(400).json({
        error: 'Invalid plan data',
        message: 'Travel plan data is required'
      });
    }

    const {
      destination,
      startDate,
      days,
      travelers,
      budget,
      preferences = [],
      additionalRequirements = ''
    } = planData;

    db.run(
      `INSERT INTO travel_plans
       (user_id, destination, start_date, days, travelers, budget, preferences, additional_requirements, plan_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        destination,
        startDate,
        days,
        travelers,
        budget,
        JSON.stringify(preferences),
        additionalRequirements,
        JSON.stringify(planData)
      ],
      function(err) {
        if (err) {
          console.error('Error saving travel plan:', err);
          return res.status(500).json({
            error: 'Failed to save travel plan',
            message: 'Could not save your travel plan'
          });
        }

        res.json({
          success: true,
          planId: this.lastID,
          message: 'Travel plan saved successfully'
        });
      }
    );
  } catch (error) {
    console.error('Save travel plan error:', error);
    res.status(500).json({
      error: 'Failed to save travel plan',
      message: 'An error occurred while saving your travel plan'
    });
  }
});

// Get user's travel plan history
router.get('/history', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    db.all(
      `SELECT id, destination, start_date, days, travelers, budget, created_at
       FROM travel_plans
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId],
      (err, plans) => {
        if (err) {
          console.error('Error fetching travel history:', err);
          return res.status(500).json({
            error: 'Failed to fetch travel history',
            message: 'Could not retrieve your travel plans'
          });
        }

        res.json(plans.map(plan => ({
          id: plan.id,
          destination: plan.destination,
          startDate: plan.start_date,
          days: plan.days,
          travelers: plan.travelers,
          budget: plan.budget,
          createdAt: plan.created_at
        })));
      }
    );
  } catch (error) {
    console.error('Travel history error:', error);
    res.status(500).json({
      error: 'Failed to fetch travel history',
      message: 'An error occurred while retrieving your travel plans'
    });
  }
});

// Get specific travel plan details
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    db.get(
      `SELECT plan_data FROM travel_plans WHERE id = ? AND user_id = ?`,
      [id, userId],
      (err, plan) => {
        if (err) {
          console.error('Error fetching travel plan:', err);
          return res.status(500).json({
            error: 'Failed to fetch travel plan',
            message: 'Could not retrieve the travel plan'
          });
        }

        if (!plan) {
          return res.status(404).json({
            error: 'Travel plan not found',
            message: 'The requested travel plan does not exist'
          });
        }

        res.json(JSON.parse(plan.plan_data));
      }
    );
  } catch (error) {
    console.error('Get travel plan error:', error);
    res.status(500).json({
      error: 'Failed to fetch travel plan',
      message: 'An error occurred while retrieving the travel plan'
    });
  }
});

// Delete travel plan
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    db.run(
      `DELETE FROM travel_plans WHERE id = ? AND user_id = ?`,
      [id, userId],
      function(err) {
        if (err) {
          console.error('Error deleting travel plan:', err);
          return res.status(500).json({
            error: 'Failed to delete travel plan',
            message: 'Could not delete the travel plan'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            error: 'Travel plan not found',
            message: 'The travel plan does not exist or you do not have permission to delete it'
          });
        }

        res.json({
          success: true,
          message: 'Travel plan deleted successfully'
        });
      }
    );
  } catch (error) {
    console.error('Delete travel plan error:', error);
    res.status(500).json({
      error: 'Failed to delete travel plan',
      message: 'An error occurred while deleting the travel plan'
    });
  }
});

// Mock travel plan generator
function generateMockTravelPlan(params) {
  const {
    destination,
    startDate,
    days,
    travelers,
    budget,
    preferences = [],
    additionalRequirements = ''
  } = params;

  const dailyBudget = Math.floor(budget / days);
  const itinerary = [];

  // Generate daily itinerary
  for (let day = 1; day <= days; day++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() + day - 1);

    itinerary.push({
      day,
      date: currentDate.toISOString().split('T')[0],
      schedule: [
        {
          time: "09:00-12:00",
          activity: `探索${destination}主要景点`,
          description: `参观${destination}最著名的景点和地标建筑`,
          location: `${destination}市中心`
        },
        {
          time: "12:00-13:30",
          activity: "午餐时间",
          description: "品尝当地特色美食",
          location: "当地餐厅"
        },
        {
          time: "14:00-17:00",
          activity: `文化体验活动`,
          description: `深入了解${destination}的文化和历史`,
          location: `${destination}文化区`
        },
        {
          time: "18:00-20:00",
          activity: "晚餐与休闲",
          description: "享受当地美食和夜生活",
          location: "特色餐厅"
        }
      ],
      accommodation: {
        name: `${destination}精品酒店`,
        address: `${destination}市中心`,
        price: Math.floor(dailyBudget * 0.4)
      },
      restaurants: [
        {
          name: `${destination}特色餐厅`,
          type: "当地菜系",
          price: Math.floor(dailyBudget * 0.2)
        }
      ],
      transportation: [
        {
          from: "酒店",
          to: "景点",
          method: "公共交通",
          duration: "30分钟",
          cost: Math.floor(dailyBudget * 0.1)
        }
      ],
      tips: [
        "记得携带相机记录美好时刻",
        "穿着舒适的鞋子便于步行",
        "注意当地天气变化"
      ],
      dailyBudget
    });
  }

  return {
    destination,
    days,
    travelers,
    budget,
    preferences,
    summary: `为您精心规划的${destination}${days}日游行程，总预算${budget}元，适合${travelers}人出行`,
    itinerary,
    budgetBreakdown: [
      {
        category: "住宿",
        amount: Math.floor(budget * 0.4),
        percentage: 40
      },
      {
        category: "餐饮",
        amount: Math.floor(budget * 0.3),
        percentage: 30
      },
      {
        category: "交通",
        amount: Math.floor(budget * 0.15),
        percentage: 15
      },
      {
        category: "景点门票",
        amount: Math.floor(budget * 0.1),
        percentage: 10
      },
      {
        category: "购物娱乐",
        amount: Math.floor(budget * 0.05),
        percentage: 5
      }
    ],
    weatherTips: "建议携带雨具，注意防晒",
    safetyTips: "保管好个人财物，注意交通安全",
    essentials: ["身份证件", "充电宝", "常用药品", "防晒用品"]
  };
}

module.exports = router;