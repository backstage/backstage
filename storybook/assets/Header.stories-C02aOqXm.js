import{j as e}from"./iframe-DrKxG0dR.js";import{H as o}from"./Header-UejOznsR.js";import{P as p}from"./Page-hchfovYx.js";import{H as r}from"./HeaderLabel-DqijQ3b1.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-D5qy1jIA.js";import"./Box-CnkKIuW9.js";import"./styled-Cf-KLB6_.js";import"./Grid-DsVkw9lL.js";import"./makeStyles-DhuPBfE9.js";import"./Breadcrumbs-COn-V5sP.js";import"./index-B9sM2jn7.js";import"./Popover-DSEhMEev.js";import"./Modal-DupjsqVQ.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-wPwRZVzd.js";import"./List-DZfd2Fqr.js";import"./ListContext-FBiAvLq8.js";import"./ListItem-CRUpv0TW.js";import"./Link-BzCmGl14.js";import"./index-0hbZtHfD.js";import"./lodash-B1Cz28a2.js";import"./useApp-feNaD8Rw.js";import"./index-DDI0tmA0.js";import"./useAnalytics-5HekYuAO.js";import"./Page-CdZAn40T.js";import"./useMediaQuery-SJ4fYHlK.js";import"./Tooltip-Co_GCMZI.js";import"./Popper-CC69NjQi.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
