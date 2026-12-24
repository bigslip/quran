import React, { useCallback, useEffect, useState } from 'react';

import dynamic from 'next/dynamic';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';

import { selectNavbar, setIsNavigationDrawerOpen } from '@/redux/slices/navbar';

const SterlingGateNav = dynamic(() => import('./SterlingGateNav'), {
  ssr: false,
});

const NavigationDrawer = () => {
  const dispatch = useDispatch();
  const { isNavigationDrawerOpen, isLanguageDrawerOpen } = useSelector(selectNavbar, shallowEqual);
  const [hasOpened, setHasOpened] = useState(isNavigationDrawerOpen);

  useEffect(() => {
    if (isNavigationDrawerOpen) {
      setHasOpened(true);
    }
  }, [isNavigationDrawerOpen]);

  const handleClose = useCallback(() => {
    if (!isLanguageDrawerOpen) {
      dispatch(setIsNavigationDrawerOpen(false));
    }
  }, [dispatch, isLanguageDrawerOpen]);

  if (!isNavigationDrawerOpen && !hasOpened) {
    return null;
  }

  return (
    <SterlingGateNav
      isOpen={isNavigationDrawerOpen}
      onClose={handleClose}
      isLanguageDrawerOpen={isLanguageDrawerOpen}
    />
  );
};

export default NavigationDrawer;
