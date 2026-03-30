/**
 * Actions 导出
 * 
 * 统一导出所有 Action 类
 */

const CheckLoginAction = require('./checkLogin');
const AccountOverviewAction = require('./accountOverview');
const NoteListAction = require('./noteList');
const NoteDetailAction = require('./noteDetail');
const FanAnalysisAction = require('./fanAnalysis');
const DataOverviewAction = require('./dataOverview');
const CommentAnalysisAction = require('./commentAnalysis');

const actions = {
  checkLogin: CheckLoginAction,
  accountOverview: AccountOverviewAction,
  noteList: NoteListAction,
  noteDetail: NoteDetailAction,
  fanAnalysis: FanAnalysisAction,
  dataOverview: DataOverviewAction,
  commentAnalysis: CommentAnalysisAction
};

/**
 * 创建 Action 实例
 */
const createAction = (name, config = {}) => {
  const ActionClass = actions[name];
  if (!ActionClass) {
    throw new Error(`Action ${name} not found`);
  }
  return new ActionClass(config);
};

/**
 * 执行 Action
 */
const executeAction = async (name, context = {}, config = {}) => {
  const action = createAction(name, config);
  return await action.execute(context);
};

/**
 * 列出所有可用 Action
 */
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
  // 导出所有 Action 类
  CheckLoginAction,
  AccountOverviewAction,
  NoteListAction,
  NoteDetailAction,
  FanAnalysisAction,
  DataOverviewAction,
  CommentAnalysisAction
};
