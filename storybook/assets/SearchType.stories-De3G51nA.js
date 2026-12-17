import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-jjS6eylU.js";import{M as j}from"./MenuBook-BCXIWh4G.js";import{S as u}from"./SearchType-yLy0ZkO5.js";import{s as g,M as P}from"./api-DqzfAq93.js";import{S as R}from"./SearchContext-Dq5yZnz0.js";import{S as m}from"./Grid-CQz9jQxQ.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-BVp63ih6.js";import"./useAsync-Dq07a3b6.js";import"./useMountedState-DKknUJ8k.js";import"./translation-CsOL6WEr.js";import"./Box-BeqrArCB.js";import"./styled-BnRj0rUc.js";import"./AccordionDetails-C7zs3Ivf.js";import"./index-B9sM2jn7.js";import"./Collapse-CuRumWu9.js";import"./List-BzIcHIAl.js";import"./ListContext-Dhd9NGVb.js";import"./Separator-Bz7mba-Z.js";import"./Separator-BzO6aV3v.js";import"./utils-CgYfUuxp.js";import"./useObjectRef-D2Ev3rzQ.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./CollectionBuilder-0diN7SdR.js";import"./Hidden-ChOPstBT.js";import"./ListItem-DVjV1uef.js";import"./ListItemIcon-BWGEnw-2.js";import"./ListItemText-CTWoTwm1.js";import"./makeStyles-DN9JAPld.js";import"./Tabs-XfXYcELu.js";import"./KeyboardArrowRight-BeCVANXm.js";import"./FormLabel-C6eGQbvC.js";import"./formControlState-DX5LLOVm.js";import"./InputLabel-D1dGoL-j.js";import"./Select-B2F6-5O1.js";import"./Popover-CvND8e4M.js";import"./Modal-Dx0CMQCN.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-ncaxgKP8.js";import"./MenuItem-CHQ8VVbP.js";import"./Checkbox-Bjjg8_Ux.js";import"./SwitchBase-Cajzh-gy.js";import"./Chip-DyRFcrVZ.js";import"./useAnalytics-e-3YDOc0.js";import"./lodash-H2NsgfGU.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
