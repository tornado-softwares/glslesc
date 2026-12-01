import { fsRouter } from "waku";
import adapter from "waku/adapters/vercel";

export default adapter(fsRouter(import.meta.glob("./pages/**/*.{tsx,ts}")), {
	static: true,
});
