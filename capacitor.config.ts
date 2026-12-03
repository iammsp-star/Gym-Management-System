const config = {
  appId: 'com.aapkagym.owner',
  appName: 'Aapka Gym Owner',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#059669',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#059669',
    },
  },
};

export default config;

