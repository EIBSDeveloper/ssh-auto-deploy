export function setTheme(theme: string) {
    const html = document.documentElement;

    if (theme === 'dark') {
        html.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    } else {
        html.classList.remove('dark');
        localStorage.setItem('theme', 'light');
    }
}

export function loadTheme() {
    const saved = localStorage.getItem('theme') || 'light';
    setTheme(saved);
}