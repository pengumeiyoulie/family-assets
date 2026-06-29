export default {
  pages: [
    'pages/dashboard/index',
    'pages/assets/index',
    'pages/stats/index',
    'pages/users/index',
    'pages/settings/index',
    'pages/advice/index',
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#fff',
    navigationBarTitleText: '家庭资产',
    navigationBarTextStyle: 'black',
  },
  tabBar: {
    color: '#8c8c8c',
    selectedColor: '#1677ff',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/dashboard/index',
        text: '总览',
        iconPath: 'assets/dashboard.png',
        selectedIconPath: 'assets/dashboard-active.png',
      },
      {
        pagePath: 'pages/assets/index',
        text: '资产',
        iconPath: 'assets/assets.png',
        selectedIconPath: 'assets/assets-active.png',
      },
      {
        pagePath: 'pages/stats/index',
        text: '统计',
        iconPath: 'assets/stats.png',
        selectedIconPath: 'assets/stats-active.png',
      },
      {
        pagePath: 'pages/settings/index',
        text: '设置',
        iconPath: 'assets/settings.png',
        selectedIconPath: 'assets/settings-active.png',
      },
    ],
  },
}
