const themeConfig = {
  locale: 'en',
  theme: localStorage.getItem('theme') || 'light',
  menu: 'vertical',
  layout: 'full',
  rtlClass: 'ltr',
  animation: '',
  navbar: 'navbar-sticky',
  semidark: false,
};

export default themeConfig;