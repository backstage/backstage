import{j as e}from"./iframe-DIzYURGG.js";import{H as o}from"./Header-CTSfQlcc.js";import{P as p}from"./Page-DJGAAzAE.js";import{H as r}from"./HeaderLabel-qDjbaWT3.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-YLFn8OeO.js";import"./Box-Dd3D3vOV.js";import"./styled-0Z99DvJM.js";import"./Grid-BwVJYRoQ.js";import"./makeStyles-BiGiiSgg.js";import"./Breadcrumbs-u-JtfkIu.js";import"./index-B9sM2jn7.js";import"./Popover-CTMzwDEK.js";import"./Modal-6qnLBN41.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CtYWfh-j.js";import"./List-Ch2re-IP.js";import"./ListContext-DYqVr-31.js";import"./ListItem-5lStQ7xs.js";import"./Link-DqXWClhA.js";import"./index-SHrBS6G2.js";import"./lodash-CT00A4ZK.js";import"./useApp-RRidHd7x.js";import"./index-CZvxqxY-.js";import"./useAnalytics-RU_0cBLZ.js";import"./Page-DmaptBkD.js";import"./useMediaQuery-BjLxiPfa.js";import"./Tooltip-clLeeIkI.js";import"./Popper-CzPXwbal.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
