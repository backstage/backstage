import{j as e}from"./iframe-jjS6eylU.js";import{H as o}from"./Header-CVTqLM39.js";import{P as p}from"./Page-CmnrEVcR.js";import{H as r}from"./HeaderLabel-D6kocPym.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-7cflG27Y.js";import"./Box-BeqrArCB.js";import"./styled-BnRj0rUc.js";import"./Grid-CQz9jQxQ.js";import"./makeStyles-DN9JAPld.js";import"./Breadcrumbs-D03m2lqb.js";import"./index-B9sM2jn7.js";import"./Popover-CvND8e4M.js";import"./Modal-Dx0CMQCN.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-ncaxgKP8.js";import"./List-BzIcHIAl.js";import"./ListContext-Dhd9NGVb.js";import"./ListItem-DVjV1uef.js";import"./Link-Bq5mCG1n.js";import"./index-DFUZIDsJ.js";import"./lodash-H2NsgfGU.js";import"./useApp-CrE6HD3o.js";import"./index-DaftK5RQ.js";import"./useAnalytics-e-3YDOc0.js";import"./Page-0ggZx4hV.js";import"./useMediaQuery-CN_RN6Vz.js";import"./Tooltip-irgpHXXG.js";import"./Popper-CiCx4_LN.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
