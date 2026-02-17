// controllers/payrollStatsController.js

const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const mongoose = require('mongoose');

console.log('✅✅✅ PAYROLL STATS CONTROLLER LOADED ✅✅✅');

// ===== GET PAYROLL DASHBOARD STATISTICS =====
exports.getDashboardStats = async (req, res) => {
  try {
    const { year, month, department } = req.query;
    
    console.log('📊 Getting dashboard stats:', { year, month, department });
    
    const filter = {};
    if (year && year !== 'all') filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    if (department && department !== 'all') filter.employeeDepartment = department;
    
    // Execute all queries in parallel for better performance
    const [
      payrollStats,
      departmentStats,
      monthlyTrend,
      paymentMethodStats,
      salaryRangeStats,
      recentTransactions,
      topDepartments,
      payrollSummary
    ] = await Promise.all([
      // 1. Basic payroll statistics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            maxSalary: { $max: '$netSalary' },
            minSalary: { $min: '$netSalary' },
            pendingPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
            paidPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            failedPayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } }
          }
        }
      ]),
      
      // 2. Statistics by department
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeDepartment',
            total: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            pending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
            paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            failed: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } }
          }
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 }
      ]),
      
      // 3. Monthly trend (last 12 months)
      Payroll.aggregate([
        {
          $match: {
            year: { $gte: new Date().getFullYear() - 1 }
          }
        },
        {
          $group: {
            _id: {
              year: '$year',
              month: '$month'
            },
            totalAmount: { $sum: '$netSalary' },
            count: { $sum: 1 },
            paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 }
      ]),
      
      // 4. Payment method statistics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$paymentMethod',
            total: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgAmount: { $avg: '$netSalary' }
          }
        },
        { $sort: { total: -1 } }
      ]),
      
      // 5. Salary range distribution
      Payroll.aggregate([
        { $match: filter },
        {
          $bucket: {
            groupBy: '$netSalary',
            boundaries: [0, 25000, 50000, 75000, 100000, 150000, 200000, 500000],
            default: 'Above 500K',
            output: {
              count: { $sum: 1 },
              totalAmount: { $sum: '$netSalary' },
              avgSalary: { $avg: '$netSalary' }
            }
          }
        }
      ]),
      
      // 6. Recent transactions (last 10)
      Payroll.find(filter)
        .sort({ paymentDate: -1, createdAt: -1 })
        .limit(10)
        .select('employeeName employeeDepartment netSalary paymentStatus paymentDate paymentMethod transactionId')
        .lean(),
      
      // 7. Top departments by salary expenditure
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeDepartment',
            totalAmount: { $sum: '$netSalary' },
            employeeCount: { $sum: 1 },
            avgSalary: { $avg: '$netSalary' }
          }
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 5 }
      ]),
      
      // 8. Payroll summary by status
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$paymentStatus',
            count: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $and: [{ $ne: ['$paymentDate', null] }, { $ne: ['$createdAt', null] }] },
                  { $subtract: ['$paymentDate', '$createdAt'] },
                  null
                ]
              }
            }
          }
        }
      ])
    ]);
    
    // Process monthly trend data
    const processedMonthlyTrend = monthlyTrend.map(item => ({
      period: `${item._id.month} ${item._id.year}`,
      totalAmount: item.totalAmount || 0,
      count: item.count || 0,
      paid: item.paid || 0
    }));
    
    // Process salary range data
    const processedSalaryRanges = salaryRangeStats.map(range => ({
      range: range._id,
      count: range.count || 0,
      totalAmount: range.totalAmount || 0,
      avgSalary: range.avgSalary || 0
    }));
    
    // Get basic stats or default values
    const basicStats = payrollStats[0] || {
      totalPayrolls: 0,
      totalAmount: 0,
      avgSalary: 0,
      maxSalary: 0,
      minSalary: 0,
      pendingPayments: 0,
      paidPayments: 0,
      failedPayments: 0
    };
    
    // Calculate additional metrics
    const totalProcessed = basicStats.paidPayments + basicStats.failedPayments;
    const processingRate = basicStats.totalPayrolls > 0 
      ? (totalProcessed / basicStats.totalPayrolls) * 100 
      : 0;
    
    const avgProcessingTime = payrollSummary.reduce((sum, item) => {
      return sum + (item.avgProcessingTime || 0);
    }, 0) / (payrollSummary.length || 1);
    
    // Prepare response
    const response = {
      success: true,
      data: {
        // Basic stats
        basicStats: {
          totalPayrolls: basicStats.totalPayrolls,
          totalAmount: basicStats.totalAmount,
          avgSalary: Math.round(basicStats.avgSalary * 100) / 100,
          maxSalary: basicStats.maxSalary,
          minSalary: basicStats.minSalary,
          pendingPayments: basicStats.pendingPayments,
          paidPayments: basicStats.paidPayments,
          failedPayments: basicStats.failedPayments,
          processingRate: Math.round(processingRate * 100) / 100,
          avgProcessingTime: Math.round(avgProcessingTime / (1000 * 60 * 60 * 24)) // Convert to days
        },
        
        // Department stats
        departmentStats: departmentStats.map(dept => ({
          department: dept._id || 'Unknown',
          total: dept.total || 0,
          totalAmount: dept.totalAmount || 0,
          avgSalary: Math.round(dept.avgSalary * 100) / 100,
          pending: dept.pending || 0,
          paid: dept.paid || 0,
          failed: dept.failed || 0
        })),
        
        // Monthly trend
        monthlyTrend: processedMonthlyTrend,
        
        // Payment method stats
        paymentMethodStats: paymentMethodStats.map(method => ({
          method: method._id || 'Unknown',
          total: method.total || 0,
          totalAmount: method.totalAmount || 0,
          avgAmount: Math.round(method.avgAmount * 100) / 100,
          percentage: basicStats.totalPayrolls > 0 
            ? Math.round((method.total / basicStats.totalPayrolls) * 10000) / 100 
            : 0
        })),
        
        // Salary range distribution
        salaryRangeStats: processedSalaryRanges,
        
        // Recent transactions
        recentTransactions: recentTransactions.map(transaction => ({
          employeeName: transaction.employeeName,
          department: transaction.employeeDepartment,
          amount: transaction.netSalary,
          status: transaction.paymentStatus,
          date: transaction.paymentDate,
          method: transaction.paymentMethod,
          transactionId: transaction.transactionId
        })),
        
        // Top departments
        topDepartments: topDepartments.map(dept => ({
          department: dept._id || 'Unknown',
          totalAmount: dept.totalAmount || 0,
          employeeCount: dept.employeeCount || 0,
          avgSalary: Math.round(dept.avgSalary * 100) / 100,
          percentage: basicStats.totalAmount > 0 
            ? Math.round((dept.totalAmount / basicStats.totalAmount) * 10000) / 100 
            : 0
        })),
        
        // Payroll summary
        payrollSummary: payrollSummary.map(summary => ({
          status: summary._id,
          count: summary.count || 0,
          totalAmount: summary.totalAmount || 0,
          avgProcessingDays: Math.round((summary.avgProcessingTime || 0) / (1000 * 60 * 60 * 24))
        })),
        
        // Additional calculations
        calculations: {
          totalProcessed,
          pendingPercentage: basicStats.totalPayrolls > 0 
            ? Math.round((basicStats.pendingPayments / basicStats.totalPayrolls) * 10000) / 100 
            : 0,
          paidPercentage: basicStats.totalPayrolls > 0 
            ? Math.round((basicStats.paidPayments / basicStats.totalPayrolls) * 10000) / 100 
            : 0,
          avgPayrollAmount: basicStats.totalPayrolls > 0 
            ? Math.round(basicStats.totalAmount / basicStats.totalPayrolls) 
            : 0
        }
      },
      
      // Metadata
      metadata: {
        filters: { year, month, department },
        generatedAt: new Date().toISOString(),
        dataPoints: {
          departments: departmentStats.length,
          months: processedMonthlyTrend.length,
          salaryRanges: processedSalaryRanges.length
        }
      }
    };
    
    console.log('✅ Dashboard stats generated:', {
      payrolls: basicStats.totalPayrolls,
      amount: basicStats.totalAmount,
      departments: departmentStats.length
    });
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('❌ Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating dashboard statistics'
    });
  }
};

// ===== GET ADVANCED PAYROLL ANALYTICS =====
exports.getAdvancedAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, department, employeeType } = req.query;
    
    console.log('📈 Getting advanced analytics:', { startDate, endDate, department, employeeType });
    
    const filter = {};
    
    // Date filter
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    
    // Other filters
    if (department && department !== 'all') filter.employeeDepartment = department;
    if (employeeType && employeeType !== 'all') filter.employeeType = employeeType;
    
    const [
      payrollAnalytics,
      monthlyComparison,
      departmentComparison,
      statusTimeline,
      employeePerformance,
      costAnalysis,
      efficiencyMetrics,
      forecastData
    ] = await Promise.all([
      // 1. Payroll analytics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            medianSalary: { $avg: '$netSalary' }, // Note: MongoDB doesn't have median, using avg
            stdDevSalary: { $stdDevPop: '$netSalary' },
            salaryVariance: { $stdDevSamp: '$netSalary' },
            minSalary: { $min: '$netSalary' },
            maxSalary: { $max: '$netSalary' },
            q1Salary: { $percentile: { input: '$netSalary', p: [0.25] } },
            q3Salary: { $percentile: { input: '$netSalary', p: [0.75] } }
          }
        }
      ]),
      
      // 2. Monthly comparison
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              year: '$year',
              month: '$month'
            },
            totalAmount: { $sum: '$netSalary' },
            payrollCount: { $sum: 1 },
            avgSalary: { $avg: '$netSalary' },
            paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 12 }
      ]),
      
      // 3. Department comparison
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeDepartment',
            totalAmount: { $sum: '$netSalary' },
            payrollCount: { $sum: 1 },
            avgSalary: { $avg: '$netSalary' },
            minSalary: { $min: '$netSalary' },
            maxSalary: { $max: '$netSalary' },
            costPerEmployee: { $avg: '$netSalary' },
            efficiencyScore: {
              $avg: {
                $multiply: [
                  { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0.5] },
                  100
                ]
              }
            }
          }
        },
        { $sort: { totalAmount: -1 } }
      ]),
      
      // 4. Status timeline
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              status: '$paymentStatus'
            },
            count: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' }
          }
        },
        { $sort: { '_id.date': 1 } }
      ]),
      
      // 5. Employee performance analytics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeId',
            employeeName: { $first: '$employeeName' },
            department: { $first: '$employeeDepartment' },
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            onTimePayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            latePayments: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
            paymentEfficiency: {
              $avg: {
                $cond: [
                  { $eq: ['$paymentStatus', 'Paid'] },
                  100,
                  { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 50, 0] }
                ]
              }
            }
          }
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 20 }
      ]),
      
      // 6. Cost analysis
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              year: '$year',
              month: '$month'
            },
            totalCost: { $sum: '$netSalary' },
            avgCostPerEmployee: { $avg: '$netSalary' },
            costBreakdown: {
              $push: {
                department: '$employeeDepartment',
                amount: '$netSalary',
                status: '$paymentStatus'
              }
            },
            costEfficiency: {
              $avg: {
                $cond: [
                  { $eq: ['$paymentStatus', 'Paid'] },
                  100,
                  { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 75, 0] }
                ]
              }
            }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } }
      ]),
      
      // 7. Efficiency metrics
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              year: '$year',
              month: '$month'
            },
            totalProcessed: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } },
            totalPending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 1, 0] } },
            totalFailed: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] } },
            avgProcessingTime: {
              $avg: {
                $cond: [
                  { $and: [{ $ne: ['$paymentDate', null] }, { $ne: ['$createdAt', null] }] },
                  { $subtract: ['$paymentDate', '$createdAt'] },
                  null
                ]
              }
            },
            processingEfficiency: {
              $avg: {
                $cond: [
                  { $eq: ['$paymentStatus', 'Paid'] },
                  100,
                  { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, 50, 0] }
                ]
              }
            }
          }
        }
      ]),
      
      // 8. Forecast data (simple trend analysis)
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              year: '$year',
              month: '$month'
            },
            totalAmount: { $sum: '$netSalary' },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);
    
    // Process analytics data
    const analytics = payrollAnalytics[0] || {};
    
    // Calculate forecast (simple linear regression)
    let forecast = [];
    if (forecastData.length >= 3) {
      const last3Months = forecastData.slice(-3);
      const avgGrowth = last3Months.reduce((sum, month, index, arr) => {
        if (index > 0) {
          const growth = (month.totalAmount - arr[index - 1].totalAmount) / arr[index - 1].totalAmount;
          return sum + growth;
        }
        return sum;
      }, 0) / (last3Months.length - 1);
      
      // Forecast next 3 months
      const lastMonth = last3Months[last3Months.length - 1];
      for (let i = 1; i <= 3; i++) {
        const forecastAmount = lastMonth.totalAmount * (1 + avgGrowth);
        forecast.push({
          period: `Month +${i}`,
          forecastAmount: Math.round(forecastAmount),
          confidence: Math.max(0, 100 - (i * 20)) // Confidence decreases with time
        });
      }
    }
    
    // Prepare response
    const response = {
      success: true,
      data: {
        // Core analytics
        coreAnalytics: {
          totalPayrolls: analytics.totalPayrolls || 0,
          totalAmount: analytics.totalAmount || 0,
          avgSalary: Math.round(analytics.avgSalary * 100) / 100 || 0,
          medianSalary: Math.round(analytics.medianSalary * 100) / 100 || 0,
          stdDevSalary: Math.round(analytics.stdDevSalary * 100) / 100 || 0,
          salaryVariance: Math.round(analytics.salaryVariance * 100) / 100 || 0,
          salaryRange: {
            min: analytics.minSalary || 0,
            max: analytics.maxSalary || 0,
            q1: analytics.q1Salary ? Math.round(analytics.q1Salary[0] * 100) / 100 : 0,
            q3: analytics.q3Salary ? Math.round(analytics.q3Salary[0] * 100) / 100 : 0,
            iqr: analytics.q1Salary && analytics.q3Salary 
              ? Math.round((analytics.q3Salary[0] - analytics.q1Salary[0]) * 100) / 100 
              : 0
          }
        },
        
        // Monthly comparison
        monthlyComparison: monthlyComparison.map(item => ({
          period: `${item._id.month} ${item._id.year}`,
          totalAmount: item.totalAmount || 0,
          payrollCount: item.payrollCount || 0,
          avgSalary: Math.round(item.avgSalary * 100) / 100,
          paidCount: item.paidCount || 0,
          pendingCount: item.pendingCount || 0,
          completionRate: item.payrollCount > 0 
            ? Math.round((item.paidCount / item.payrollCount) * 10000) / 100 
            : 0
        })),
        
        // Department analysis
        departmentAnalysis: departmentComparison.map(dept => ({
          department: dept._id || 'Unknown',
          totalAmount: dept.totalAmount || 0,
          payrollCount: dept.payrollCount || 0,
          avgSalary: Math.round(dept.avgSalary * 100) / 100,
          salaryRange: {
            min: dept.minSalary || 0,
            max: dept.maxSalary || 0
          },
          costPerEmployee: Math.round(dept.costPerEmployee * 100) / 100,
          efficiencyScore: Math.round(dept.efficiencyScore * 100) / 100,
          costShare: analytics.totalAmount > 0 
            ? Math.round((dept.totalAmount / analytics.totalAmount) * 10000) / 100 
            : 0
        })),
        
        // Status timeline
        statusTimeline: statusTimeline.map(item => ({
          date: item._id.date,
          status: item._id.status,
          count: item.count || 0,
          amount: item.totalAmount || 0
        })),
        
        // Employee performance
        employeePerformance: employeePerformance.map(emp => ({
          employeeId: emp._id,
          employeeName: emp.employeeName,
          department: emp.department,
          totalPayrolls: emp.totalPayrolls || 0,
          totalAmount: emp.totalAmount || 0,
          avgSalary: Math.round(emp.avgSalary * 100) / 100,
          onTimePayments: emp.onTimePayments || 0,
          latePayments: emp.latePayments || 0,
          paymentEfficiency: Math.round(emp.paymentEfficiency * 100) / 100,
          reliabilityScore: emp.totalPayrolls > 0 
            ? Math.round((emp.onTimePayments / emp.totalPayrolls) * 10000) / 100 
            : 0
        })),
        
        // Cost analysis
        costAnalysis: costAnalysis.map(item => ({
          period: `${item._id.month} ${item._id.year}`,
          totalCost: item.totalCost || 0,
          avgCostPerEmployee: Math.round(item.avgCostPerEmployee * 100) / 100,
          costEfficiency: Math.round(item.costEfficiency * 100) / 100,
          costTrend: item.totalCost || 0 // For trend analysis
        })),
        
        // Efficiency metrics
        efficiencyMetrics: efficiencyMetrics.map(item => ({
          period: `${item._id.month} ${item._id.year}`,
          totalProcessed: item.totalProcessed || 0,
          totalPending: item.totalPending || 0,
          totalFailed: item.totalFailed || 0,
          avgProcessingTime: item.avgProcessingTime 
            ? Math.round(item.avgProcessingTime / (1000 * 60 * 60 * 24)) 
            : 0,
          processingEfficiency: Math.round(item.processingEfficiency * 100) / 100,
          successRate: (item.totalProcessed + item.totalPending + item.totalFailed) > 0 
            ? Math.round((item.totalProcessed / (item.totalProcessed + item.totalPending + item.totalFailed)) * 10000) / 100 
            : 0
        })),
        
        // Forecast and predictions
        forecast: {
          nextMonths: forecast,
          trend: analytics.totalAmount > 0 ? 'growing' : 'stable',
          confidence: forecast.length > 0 ? forecast[0].confidence : 0,
          recommendations: generateRecommendations(analytics, monthlyComparison)
        },
        
        // Insights and KPIs
        insights: {
          totalEmployees: employeePerformance.length,
          avgProcessingTime: efficiencyMetrics.length > 0 
            ? efficiencyMetrics.reduce((sum, item) => sum + (item.avgProcessingTime || 0), 0) / efficiencyMetrics.length 
            : 0,
          overallEfficiency: departmentComparison.length > 0 
            ? departmentComparison.reduce((sum, dept) => sum + (dept.efficiencyScore || 0), 0) / departmentComparison.length 
            : 0,
          costEffectiveness: analytics.totalAmount > 0 
            ? Math.round((analytics.totalAmount / (analytics.totalPayrolls || 1)) * 100) / 100 
            : 0
        }
      },
      
      // Metadata
      metadata: {
        generatedAt: new Date().toISOString(),
        filtersApplied: {
          startDate,
          endDate,
          department,
          employeeType
        },
        dataPoints: {
          months: monthlyComparison.length,
          departments: departmentComparison.length,
          employees: employeePerformance.length
        }
      }
    };
    
    console.log('✅ Advanced analytics generated');
    
    res.status(200).json(response);
    
  } catch (error) {
    console.error('❌ Get advanced analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating advanced analytics'
    });
  }
};

// ===== GET PAYROLL SUMMARY REPORT =====
exports.getPayrollSummaryReport = async (req, res) => {
  try {
    const { year, month, format = 'json' } = req.query;
    
    console.log('📋 Getting payroll summary report:', { year, month, format });
    
    const filter = {};
    if (year && year !== 'all') filter.year = parseInt(year);
    if (month && month !== 'all') filter.month = month;
    
    const [
      summaryData,
      departmentSummary,
      monthlySummary,
      paymentSummary,
      employeeSummary,
      attendanceSummary
    ] = await Promise.all([
      // Main summary
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            paidAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$netSalary', 0] } },
            pendingAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Pending'] }, '$netSalary', 0] } },
            failedAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, '$netSalary', 0] } }
          }
        }
      ]),
      
      // Department summary
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeDepartment',
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } }
          }
        },
        { $sort: { totalAmount: -1 } }
      ]),
      
      // Monthly summary (if no specific month selected)
      !month || month === 'all' ? Payroll.aggregate([
        { $match: { year: parseInt(year) || new Date().getFullYear() } },
        {
          $group: {
            _id: '$month',
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] } }
          }
        },
        { $sort: { _id: 1 } }
      ]) : Promise.resolve([]),
      
      // Payment method summary
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$paymentMethod',
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgAmount: { $avg: '$netSalary' }
          }
        },
        { $sort: { totalAmount: -1 } }
      ]),
      
      // Employee summary (top 10 by amount)
      Payroll.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$employeeId',
            employeeName: { $first: '$employeeName' },
            department: { $first: '$employeeDepartment' },
            totalPayrolls: { $sum: 1 },
            totalAmount: { $sum: '$netSalary' },
            avgSalary: { $avg: '$netSalary' },
            paymentStatus: { $push: '$paymentStatus' }
          }
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 }
      ]),
      
      // Attendance summary (if available)
      Payroll.aggregate([
        { $match: { ...filter, attendanceDays: { $exists: true } } },
        {
          $group: {
            _id: null,
            avgAttendance: { $avg: '$attendanceDays' },
            avgWorkingDays: { $avg: '$workingDays' },
            totalPresent: { $sum: '$presentDays' },
            totalAbsent: { $sum: '$absentDays' },
            totalLeave: { $sum: '$leaveDays' }
          }
        }
      ])
    ]);
    
    const summary = summaryData[0] || {};
    
    // Prepare report
    const report = {
      reportTitle: `Payroll Summary Report - ${month || 'All Months'} ${year || 'All Years'}`,
      generatedDate: new Date().toISOString(),
      
      // Executive Summary
      executiveSummary: {
        totalPayrolls: summary.totalPayrolls || 0,
        totalAmount: summary.totalAmount || 0,
        avgSalary: Math.round(summary.avgSalary * 100) / 100 || 0,
        paidAmount: summary.paidAmount || 0,
        pendingAmount: summary.pendingAmount || 0,
        failedAmount: summary.failedAmount || 0,
        completionRate: summary.totalPayrolls > 0 
          ? Math.round(((summary.paidAmount || 0) / summary.totalAmount) * 10000) / 100 
          : 0
      },
      
      // Department Analysis
      departmentAnalysis: departmentSummary.map(dept => ({
        department: dept._id || 'Unknown',
        totalPayrolls: dept.totalPayrolls || 0,
        totalAmount: dept.totalAmount || 0,
        avgSalary: Math.round(dept.avgSalary * 100) / 100,
        paidCount: dept.paidCount || 0,
        completionRate: dept.totalPayrolls > 0 
          ? Math.round((dept.paidCount / dept.totalPayrolls) * 10000) / 100 
          : 0,
        shareOfTotal: summary.totalAmount > 0 
          ? Math.round((dept.totalAmount / summary.totalAmount) * 10000) / 100 
          : 0
      })),
      
      // Monthly Analysis (if applicable)
      monthlyAnalysis: monthlySummary.map(monthData => ({
        month: monthData._id,
        totalPayrolls: monthData.totalPayrolls || 0,
        totalAmount: monthData.totalAmount || 0,
        avgSalary: Math.round(monthData.avgSalary * 100) / 100,
        paidCount: monthData.paidCount || 0,
        trend: monthData.totalAmount || 0 // For visualization
      })),
      
      // Payment Method Analysis
      paymentMethodAnalysis: paymentSummary.map(method => ({
        method: method._id || 'Unknown',
        totalPayrolls: method.totalPayrolls || 0,
        totalAmount: method.totalAmount || 0,
        avgAmount: Math.round(method.avgAmount * 100) / 100,
        percentage: summary.totalPayrolls > 0 
          ? Math.round((method.totalPayrolls / summary.totalPayrolls) * 10000) / 100 
          : 0
      })),
      
      // Top Employees
      topEmployees: employeeSummary.map(emp => ({
        employeeId: emp._id,
        employeeName: emp.employeeName,
        department: emp.department,
        totalPayrolls: emp.totalPayrolls || 0,
        totalAmount: emp.totalAmount || 0,
        avgSalary: Math.round(emp.avgSalary * 100) / 100,
        paidCount: emp.paymentStatus.filter(s => s === 'Paid').length,
        paymentRate: emp.totalPayrolls > 0 
          ? Math.round((emp.paymentStatus.filter(s => s === 'Paid').length / emp.totalPayrolls) * 10000) / 100 
          : 0
      })),
      
      // Attendance Summary (if available)
      attendanceSummary: attendanceSummary.length > 0 ? {
        avgAttendance: Math.round(attendanceSummary[0].avgAttendance * 100) / 100,
        avgWorkingDays: Math.round(attendanceSummary[0].avgWorkingDays * 100) / 100,
        attendanceRate: attendanceSummary[0].avgWorkingDays > 0 
          ? Math.round((attendanceSummary[0].avgAttendance / attendanceSummary[0].avgWorkingDays) * 10000) / 100 
          : 0,
        totalPresent: attendanceSummary[0].totalPresent || 0,
        totalAbsent: attendanceSummary[0].totalAbsent || 0,
        totalLeave: attendanceSummary[0].totalLeave || 0
      } : null,
      
      // Key Findings
      keyFindings: generateKeyFindings(summary, departmentSummary, paymentSummary),
      
      // Recommendations
      recommendations: generateReportRecommendations(summary, departmentSummary)
    };
    
    console.log('✅ Payroll summary report generated');
    
    res.status(200).json({
      success: true,
      data: report,
      metadata: {
        format,
        filters: { year, month },
        generatedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Get payroll summary report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error generating summary report'
    });
  }
};

// ===== HELPER FUNCTIONS =====

// Generate recommendations based on analytics
function generateRecommendations(analytics, monthlyComparison) {
  const recommendations = [];
  
  if (!analytics || !monthlyComparison) return recommendations;
  
  // Check for high pending payments
  const pendingRate = analytics.pendingPayments > 0 
    ? (analytics.pendingPayments / analytics.totalPayrolls) * 100 
    : 0;
  
  if (pendingRate > 20) {
    recommendations.push({
      type: 'warning',
      title: 'High Pending Payments',
      description: `${pendingRate.toFixed(1)}% of payments are pending. Consider improving payment processing efficiency.`,
      action: 'Review pending payments and optimize processing workflow',
      priority: 'high'
    });
  }
  
  // Check for salary variance
  if (analytics.stdDevSalary && analytics.avgSalary) {
    const cv = (analytics.stdDevSalary / analytics.avgSalary) * 100;
    if (cv > 50) {
      recommendations.push({
        type: 'info',
        title: 'High Salary Variance',
        description: `Salary coefficient of variation is ${cv.toFixed(1)}%. Consider reviewing salary structure.`,
        action: 'Analyze salary distribution and equity',
        priority: 'medium'
      });
    }
  }
  
  // Check for monthly trends
  if (monthlyComparison.length >= 2) {
    const lastMonth = monthlyComparison[monthlyComparison.length - 1];
    const prevMonth = monthlyComparison[monthlyComparison.length - 2];
    
    if (lastMonth && prevMonth) {
      const growthRate = ((lastMonth.totalAmount - prevMonth.totalAmount) / prevMonth.totalAmount) * 100;
      
      if (growthRate > 20) {
        recommendations.push({
          type: 'success',
          title: 'Strong Growth',
          description: `Payroll amount increased by ${growthRate.toFixed(1)}% compared to previous month.`,
          action: 'Maintain growth momentum',
          priority: 'low'
        });
      } else if (growthRate < -10) {
        recommendations.push({
          type: 'warning',
          title: 'Declining Trend',
          description: `Payroll amount decreased by ${Math.abs(growthRate).toFixed(1)}%.`,
          action: 'Investigate reasons for decline',
          priority: 'medium'
        });
      }
    }
  }
  
  return recommendations.slice(0, 5); // Return top 5 recommendations
}

// Generate key findings for report
function generateKeyFindings(summary, departmentSummary, paymentSummary) {
  const findings = [];
  
  if (!summary) return findings;
  
  // Total payrolls
  findings.push({
    metric: 'Total Payrolls',
    value: summary.totalPayrolls || 0,
    insight: summary.totalPayrolls > 100 ? 'High volume processing' : 'Moderate processing volume'
  });
  
  // Total amount
  findings.push({
    metric: 'Total Payroll Amount',
    value: `₨${(summary.totalAmount || 0).toLocaleString()}`,
    insight: summary.totalAmount > 1000000 ? 'Significant payroll expenditure' : 'Moderate expenditure'
  });
  
  // Department with highest amount
  if (departmentSummary.length > 0) {
    const topDept = departmentSummary[0];
    findings.push({
      metric: 'Highest Spending Department',
      value: topDept._id || 'Unknown',
      insight: `Accounts for ${topDept.totalAmount > 0 && summary.totalAmount > 0 
        ? Math.round((topDept.totalAmount / summary.totalAmount) * 100) 
        : 0}% of total payroll`
    });
  }
  
  // Most used payment method
  if (paymentSummary.length > 0) {
    const topMethod = paymentSummary[0];
    findings.push({
      metric: 'Most Used Payment Method',
      value: topMethod._id || 'Unknown',
      insight: `Used for ${topMethod.totalPayrolls > 0 && summary.totalPayrolls > 0 
        ? Math.round((topMethod.totalPayrolls / summary.totalPayrolls) * 100) 
        : 0}% of payments`
    });
  }
  
  return findings;
}

// Generate recommendations for report
function generateReportRecommendations(summary, departmentSummary) {
  const recommendations = [];
  
  if (!summary) return recommendations;
  
  // Efficiency recommendation
  if (summary.pendingAmount > 0 && summary.totalAmount > 0) {
    const pendingPercentage = (summary.pendingAmount / summary.totalAmount) * 100;
    if (pendingPercentage > 15) {
      recommendations.push({
        area: 'Payment Processing',
        recommendation: 'Reduce pending payments by implementing automated payment processing',
        impact: 'High',
        effort: 'Medium'
      });
    }
  }
  
  // Cost optimization
  if (departmentSummary.length > 0) {
    const highestCostDept = departmentSummary[0];
    if (highestCostDept.totalAmount > summary.totalAmount * 0.3) {
      recommendations.push({
        area: 'Cost Optimization',
        recommendation: `Review costs in ${highestCostDept._id} department for optimization opportunities`,
        impact: 'Medium',
        effort: 'Low'
      });
    }
  }
  
  // Process improvement
  if (summary.totalPayrolls > 50) {
    recommendations.push({
      area: 'Process Improvement',
      recommendation: 'Consider batch processing for payroll to improve efficiency',
      impact: 'Medium',
      effort: 'Medium'
    });
  }
  
  return recommendations;
}

// ===== MODULE EXPORTS =====
module.exports = {
  getDashboardStats: exports.getDashboardStats,
  getAdvancedAnalytics: exports.getAdvancedAnalytics,
  getPayrollSummaryReport: exports.getPayrollSummaryReport
};