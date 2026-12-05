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

  const [currentState, setCurrentState] = useState(
    window.location.hash === '#profile' ? states.PROFILE : states.HOME
  );
  const [playlist, setPlaylist] = useState(null);




    // Determine which page to display
    function renderPage() {

        switch(currentState) {

            case states.HOME:
                return <Home />;
            case states.SEARCH:
                return <Search />;
            case states.IMPORT:
                return (
                    <>
                        <Import onSelectPlaylist={setPlaylist} />
                        {playlist && <Search playlist={playlist} />}
                    </>
                );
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
      <header className="App-header"></header>
    </div>
    
    </>


  );
}

export default App;
