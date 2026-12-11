import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useAuth } from '../hooks/useAuth';
import { setSiteTitle } from '../store/themeConfigSlice';

const TitleUpdater = () => {
    const dispatch = useDispatch();
    const { settings } = useAuth();

    useEffect(() => {
        if (settings?.title) {
            const siteTitle = `${settings.title}`;
            dispatch(setSiteTitle(siteTitle));
            console.log('Site title updated to:', siteTitle);
        }
    }, [settings, dispatch]);

    return null;
};

export default TitleUpdater;
