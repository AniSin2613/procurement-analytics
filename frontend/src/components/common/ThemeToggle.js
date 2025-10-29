import React from 'react';
import styled from 'styled-components';
import { Sun, Moon } from 'react-feather';

const ToggleButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: ${props => props.theme.colors.surface};
  color: ${props => props.theme.colors.text};
  cursor: pointer;
  transition: ${props => props.theme.components.transition.default};

  &:hover {
    background: ${props => props.theme.colors.background};
    transform: scale(1.1);
  }

  svg {
    transition: transform 0.3s ease;
    transform: rotate(${props => props.isDark ? '180deg' : '0deg'});
  }
`;

const ThemeToggle = ({ isDark, toggle }) => {
  return (
    <ToggleButton onClick={toggle} isDark={isDark}>
      {isDark ? <Moon size={20} /> : <Sun size={20} />}
    </ToggleButton>
  );
};

export default ThemeToggle;
