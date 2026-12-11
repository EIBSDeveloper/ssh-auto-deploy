import React, { useState, useEffect } from 'react';
import { setTheme } from '../utils/theme';
import { Link } from 'react-router-dom';
import IconMoon from './Icon/IconMoon';
import IconSun from './Icon/IconSun';

const ThemeToggle = () => {
  const [theme, setThemeState] = useState('light');

  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    setThemeState(saved);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    setThemeState(newTheme);
  };

  return (
    <Link onClick={toggleTheme} to="" className="block p-2 rounded-full bg-surface-light/40 dark:bg-dark/40 hover:text-primary hover:bg-surface-light/90 dark:hover:bg-dark/60">{theme === 'dark' ? <IconMoon/> : <IconSun/> }</Link>
  );
};

export default ThemeToggle;