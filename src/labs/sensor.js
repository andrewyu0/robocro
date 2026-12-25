// Repeatable Gaussian samples. Keep the seed in the experiment state for replay.
export function gaussian(state) {
	function uniform() {
		state.seed = (Math.imul(1664525,state.seed) + 1013904223) >>> 0
		return (state.seed + .5) / 4294967296
	}
	return Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform())
}
