/**
 * Actions 导出
 */

const CheckLoginAction = require('./checkLogin');
const SearchAction = require('./search');
const UserProfileAction = require('./userProfile');
const NoteDetailAction = require('./noteDetail');

const actions = {
  checkLogin: CheckLoginAction,
  search: SearchAction,
  userProfile: UserProfileAction,
  noteDetail: NoteDetailAction
};

const createAction = (name, config = {}) => {
  const ActionClass = actions[name];
  if (!ActionClass) {
    throw new Error(`Action ${name} not found`);
  }
  return new ActionClass(config);
};

const executeAction = async (name, context = {}, config = {}) => {
  const action = createAction(name, config);
  return await action.execute(context);
};

const listActions = () => {
  return Object.entries(actions).map(([name, ActionClass]) => ({
    name,
    description: ActionClass.prototype.name || name
  }));
};

module.exports = {
  actions,
  createAction,
  executeAction,
  listActions,
  CheckLoginAction,
  SearchAction,
  UserProfileAction,
  NoteDetailAction
};
