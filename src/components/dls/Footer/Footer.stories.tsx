import React from 'react';

import { Provider } from 'react-redux';

import Footer from './Footer';

import getStore from '@/redux/store';

export default {
  title: 'dls/Footer',
  component: Footer,
};

interface FooterThemeStoryProps {
  theme: 'light' | 'dark' | 'sepia';
}

const Template = ({ theme }: FooterThemeStoryProps): React.ReactElement => (
  <Provider store={getStore('en')}>
    <div data-theme={theme}>
      <Footer />
    </div>
  </Provider>
);

export const LightTheme = Template.bind({});
LightTheme.args = {
  theme: 'light',
};

export const DarkTheme = Template.bind({});
DarkTheme.args = {
  theme: 'dark',
};

export const SepiaTheme = Template.bind({});
SepiaTheme.args = {
  theme: 'sepia',
};
