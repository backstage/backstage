import{j as e}from"./iframe-CD2zXzcs.js";import{H as o}from"./Header-CKiVc_83.js";import{P as p}from"./Page-Dfg2t0lE.js";import{H as r}from"./HeaderLabel-eKRphCrK.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-5DT5Be5d.js";import"./Box-DzCkmBZm.js";import"./styled-B9gxmXwu.js";import"./Grid-CZwobmWM.js";import"./makeStyles-CT29PzW4.js";import"./Breadcrumbs-DI09g-Hd.js";import"./index-B9sM2jn7.js";import"./Popover-ZETqltpG.js";import"./Modal-DogqlWFq.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BLks5_L4.js";import"./List-yPf__Dqy.js";import"./ListContext-Iz-zyCow.js";import"./ListItem-BihC3at1.js";import"./Link-B4oycd41.js";import"./index-Dl8vGag4.js";import"./lodash-B4l-vJgg.js";import"./useApp-BMLpxTTn.js";import"./index-Beao2-J4.js";import"./useAnalytics-C4W8stco.js";import"./Page-zAJDqhxR.js";import"./useMediaQuery-BjOJqlHf.js";import"./Tooltip-BNXyi0Fz.js";import"./Popper-D7J7bHtT.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
