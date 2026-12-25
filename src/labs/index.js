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

export const labs = { servo, kalman, calibrate, contact, planner, gait, trajectory, jacobian, resonance, gearing, grip, recovery }
