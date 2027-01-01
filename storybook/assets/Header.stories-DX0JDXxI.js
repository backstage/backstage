import{j as e}from"./iframe-BQijJ9-k.js";import{H as o}from"./Header-Cro3n6m2.js";import{P as p}from"./Page-BtFOcKP1.js";import{H as r}from"./HeaderLabel-M2oUaiLH.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-rlf1gaTA.js";import"./Box-Dh2v2kXe.js";import"./styled-C7J0UE1m.js";import"./Grid-BOljSSdQ.js";import"./makeStyles-DgpXs66I.js";import"./Breadcrumbs-DxfIYP46.js";import"./index-B9sM2jn7.js";import"./Popover-BYQ_rynL.js";import"./Modal-DQVCQI4-.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CpDrdfMZ.js";import"./List-5KRpfBsF.js";import"./ListContext-ClDIjyPj.js";import"./ListItem-BdpzqnY0.js";import"./Link-Dik6rLBh.js";import"./index-CvFFMRh9.js";import"./lodash-Df_iZ0BT.js";import"./useApp-gBt0nKQY.js";import"./index-DC4ICdv5.js";import"./useAnalytics-Cr5q_2hM.js";import"./Page-1Ub-QwkZ.js";import"./useMediaQuery-CGsFlmWa.js";import"./Tooltip-JbSJvb_U.js";import"./Popper-CGinMiVL.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
