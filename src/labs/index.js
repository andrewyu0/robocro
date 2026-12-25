import { servo } from './servo.js'
import { kalman } from './kalman.js'
import { calibrate } from './calibrate.js'
import { contact } from './contact.js'
import { planner } from './planner.js'
import { gait } from './gait.js'
import { trajectory } from './trajectory.js'
import { jacobian } from './jacobian.js'
import { resonance } from './resonance.js'
import { gearing } from './gearing.js'
import { grip } from './grip.js'
import { recovery } from './recovery.js'
import { stereo } from './stereo.js'
import { imu } from './imu.js'
import { odometry } from './odometry.js'
import { localize } from './localize.js'
import { mapping } from './mapping.js'
import { pursuit } from './pursuit.js'
import { frames } from './frames.js'
import { reach } from './reach.js'
import { backlash } from './backlash.js'
import { sampling } from './sampling.js'
import { rangefinder } from './rangefinder.js'
import { braking } from './braking.js'
import { frontier } from './frontier.js'
import { costmap } from './costmap.js'
import { replan } from './replan.js'
import { particles } from './particles.js'
import { scanfit } from './scanfit.js'
import { closure } from './closure.js'

export const labs = {
	servo, kalman, calibrate, contact, planner, gait,
	trajectory, jacobian, resonance, gearing, grip, recovery,
	stereo, imu, odometry, localize, mapping, pursuit,
	frames, reach, backlash, sampling, rangefinder, braking,
	frontier, costmap, replan, particles, scanfit, closure
}
