import { get} from './apiClient'

export const getDataset = async (
    organisation: string,
    repo: string,
) => {
    return await get(`/pr/${organisation}/${repo}`);
};