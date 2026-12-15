import{j as e}from"./iframe-CPGc5Cov.js";import{H as o}from"./Header-DpOKcuhb.js";import{P as p}from"./Page-DrLqDhTM.js";import{H as r}from"./HeaderLabel-CaA2-8ej.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BdYMfq-n.js";import"./Box-BqhNiprs.js";import"./styled-B_rrHifq.js";import"./Grid-CmE2cnh-.js";import"./makeStyles-D6pOHXLO.js";import"./Breadcrumbs-D2K-Ht65.js";import"./index-B9sM2jn7.js";import"./Popover-D9cj__Nt.js";import"./Modal-9Vqh5JrY.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CpVdbE6Z.js";import"./List-BGgL5jUV.js";import"./ListContext-B3DQhKkH.js";import"./ListItem-Bn_ZkxsB.js";import"./Link-p538hveB.js";import"./index-DcnxARbu.js";import"./lodash-CN_hy5Ts.js";import"./useApp-SsXk2qU3.js";import"./index-CbWSMsk3.js";import"./useAnalytics-CW-c82BR.js";import"./Page-CWc6J1l5.js";import"./useMediaQuery-DWSxvBVt.js";import"./Tooltip-CxbFnyGl.js";import"./Popper-jgYiPL6g.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
