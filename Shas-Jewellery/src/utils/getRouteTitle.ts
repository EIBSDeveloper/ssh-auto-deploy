import { routes } from '../router/routes';

export const getRouteTitle = (pathname: string) => {
    const route = routes.find(r =>
        pathname === r.path || pathname.startsWith(r.path + '/')
    );
    return route?.handle?.title || '';
};