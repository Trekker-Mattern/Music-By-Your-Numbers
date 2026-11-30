import './NavBar.css';
import { states } from '../App';

function NavBar({changeState}) {
  return (
    <div id="navbar">
      <table>
        <tr>
          <td>
            <a onClick={() => changeState(states.HOME)}>Home</a>
          </td>
          <td>
            <a onClick={() => changeState(states.SEARCH)}>Search / Query</a>
          </td>
          <td>
            <a onClick={() => changeState(states.IMPORT)}>Import</a>
          </td>
          <td>
            <a onClick={() => changeState(states.PROFILE)}>Profile</a>
          </td>
        </tr>
      </table>
      <table id="navbar-right">
        <tr>
          <td>
            <a href="https://github.com/Trekker-Mattern">GitHub</a>
          </td>
        </tr>
      </table>
    </div>
  );
}



export default NavBar;
