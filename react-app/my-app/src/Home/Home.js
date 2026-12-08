import '../Home/Home.css';
import Profile from '../Profile/Profile';
import RatedSongs from './RatedSongs';

export default function Home() {
    return (
        <>
            <h1>Music By Your Numbers</h1>
            <h3>Created by: <a href="https://github.com/Trekker-Mattern">Trekker Mattern</a>,
            <a href="https://github.com/evanengelhardt1" >Evan Englehardt</a>,
            <a>Zachary Cotton</a></h3>
            <hr></hr>
            <Profile>
            <RatedSongs />
            </Profile>
        </>
    );
}