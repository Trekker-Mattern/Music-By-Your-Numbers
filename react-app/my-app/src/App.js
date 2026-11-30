import logo from './logo.svg';
import './App.css';
import NavBar from './NavBar/NavBar';
import Home from './Home/Home';
import Search from './Search/Search';
import Import from './Import/Import';
import Profile from './Profile/Profile';
import { useState } from 'react';

export const states = {
    HOME: 'HOME',
    SEARCH: 'SEARCH',
    IMPORT: 'IMPORT',
    PROFILE: 'PROFILE',
  };
export let currentState = states.HOME;


function App() {

  const [currentState, setCurrentState] = useState(states.HOME);

    // Determine which page to display
    function renderPage() {

        switch(currentState) {

            case states.HOME:
                return <Home />;
            case states.SEARCH:
                return <Search />;
            case states.IMPORT:
                return <Import />;
            case states.PROFILE:
                return <Profile />;

            default:
                return <Home />;
        }
    }
  
  return (
    <>
    <div className="App">
      <NavBar changeState={setCurrentState} />
      {renderPage()}
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
        <p>
          Edit <code>src/App.js</code> and save to reload.
        </p>
        <a
          className="App-link"
          href="https://reactjs.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          Learn React
        </a>
      </header>
    </div>
    </>
  );
}

export default App;
