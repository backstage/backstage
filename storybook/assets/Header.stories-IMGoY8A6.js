import{j as e}from"./iframe-D67aw3Li.js";import{H as o}from"./Header-CljTGDsr.js";import{P as p}from"./Page-CAF6BzlV.js";import{H as r}from"./HeaderLabel-CaJkgmdh.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-DpTEN2z6.js";import"./Box-Dfcnqe3A.js";import"./styled-DMQ-XtRI.js";import"./Grid-hHCin1Bi.js";import"./makeStyles-D2lcYxEk.js";import"./Breadcrumbs-bPgiyV6F.js";import"./index-B9sM2jn7.js";import"./Popover-DktkEsRt.js";import"./Modal-CqM-qHhu.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CAKjIL78.js";import"./List-B5D3lpjQ.js";import"./ListContext-DPKYQhNC.js";import"./ListItem-DF9MjJ6l.js";import"./Link-CPadkgF-.js";import"./index-Beq-tiRf.js";import"./lodash-BvWCsFeg.js";import"./useApp-2ogZLnun.js";import"./index-BtXVHX1Z.js";import"./useAnalytics-vSj24vIb.js";import"./Page-BUb04OzE.js";import"./useMediaQuery-DoBExRZq.js";import"./Tooltip-BDBlJ7Zu.js";import"./Popper-BHbjOULo.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
