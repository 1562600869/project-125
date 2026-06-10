import React from 'react';
import ColorPicker from './ColorPicker';

const App: React.FC = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f7', padding: '40px 16px' }}>
      <ColorPicker />
    </div>
  );
};

export default App;
