import './NavBar.css';
import { states } from '../App';

function NavBar({changeState}) {
  return (
    <div id="navbar">
      <table>
        <tr>
          <td>
            <img src="/music_by_your_numbers_logo.png" alt="Logo" />
          </td>
          <td>
            <p onClick={() => changeState(states.HOME)}>Home</p>
          </td>
          <td>
            <p onClick={() => changeState(states.SEARCH)}>Search / Query</p>
          </td>
          <td>
            <p onClick={() => changeState(states.IMPORT)}>Import</p>
          </td>
          <td>
            <p onClick={() => changeState(states.PROFILE)}>Profile</p>
          </td>
        </tr>
      </table>
    </div>
  );
}



export default NavBar;
