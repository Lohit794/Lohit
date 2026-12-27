import {createRoot} from "react-dom/client";
import {Commands, Gesture, Sensor} from "./Demos";
import "./style.css";

function Lab() {
  return <main>
    <header><strong>LOHIT <span>STUDIOS</span></strong>
      <a href="https://lohit.daintytrillium128.chatgpt.site">Portfolio ↗</a>
    </header>
    <h1>Interactive lab</h1>
    <p>Try three small experiments. Everything runs in your browser.</p>
    <section aria-label="Interactive experiments">
      <article><small>01 &nbsp; / &nbsp; LANGUAGE</small>
        <h2>Ask in Telugu</h2>
        <p>Switch languages, then choose a command for the clock, calendar or calculator.</p>
        <Commands/>
      </article>
      <article><small>02 &nbsp; / &nbsp; GESTURES</small>
        <h2>Pinch to adjust</h2>
        <p>Move the slider to change the gap between two fingertips and see the virtual volume respond.</p>
        <Gesture/>
      </article>
      <article><small>03 &nbsp; / &nbsp; SENSORS</small>
        <h2>Test a warning</h2>
        <p>Raise the simulated reading to 70% to trigger the warning. Lower it to reset.</p>
        <Sensor/>
      </article>
    </section>
  </main>
}

createRoot(document.getElementById("root")!).render(<Lab/>);
