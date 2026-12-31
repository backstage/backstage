import{j as r,B as w,e as N,r as b,p as S}from"./iframe-CwWUWm1g.js";import{F as I,A as R}from"./index-BPbKNnGu.js";import{T as c}from"./Text-DMNPg68o.js";import{B as k}from"./BUIProvider-BNSYUh1v.js";import{L as D}from"./Link-j9bBUkYW.js";import"./preload-helper-PPVm8Dsz.js";import"./useFocusRing-G-yx658D.js";import"./useObjectRef-C68pJqtT.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./useLink-D76Jos3u.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./getMetaValue-C3VdDk0h.js";import"./getNodeText-CRVFphNL.js";import"./BUIRoutingProvider-DyDD-lQx.js";const v="_root_1dtxc_20",O="_title_1dtxc_43",T="_value_1dtxc_44",V="_list_1dtxc_73",L="_record_1dtxc_74",q="_chips_1dtxc_75",E="_field_1dtxc_85",B="_branch_1dtxc_96",C="_boolean_1dtxc_161",s={root:v,title:O,value:T,list:V,record:L,chips:q,field:E,branch:B,boolean:C};function x(t){return t===null||typeof t!="object"||b.isValidElement(t)}function M(t){return!x(t)&&!(Array.isArray(t)&&t.every(x))}function _(t,o){return r.jsx(c,{as:"span",color:o?"primary":"secondary",weight:o?"bold":"regular",children:t})}function A(t){const{data:o,formatKey:j=e=>e,className:P}=t;function h(e,a=[o]){if(e==null)return r.jsx(c,{as:"span",color:"secondary",children:e===null?"null":"—"});if(b.isValidElement(e))return e;const i=Array.isArray(a[a.length-1]);if(typeof e=="object"){if(a.includes(e))return r.jsx(c,{as:"span",children:"[Circular]"});if(Object.keys(e).length===0)return r.jsx(c,{as:"span",color:"secondary",children:Array.isArray(e)?"[]":"{}"});const d=[...a,e];if(Array.isArray(e)){const l=e.every(x);return r.jsx("div",{role:"list",className:l?s.chips:s.list,children:e.map((n,m)=>r.jsx("div",{role:"listitem",children:h(n,d)},b.isValidElement(n)&&n.key!==null?`element-${n.key}`:m))})}return r.jsx("div",{role:"list",className:i?s.record:s.list,children:Object.entries(e).map(([l,n])=>{const m=M(n);return r.jsxs("div",{role:"listitem",className:m?s.branch:s.field,children:[r.jsx("span",{children:_(j(l),m)}),h(n,d)]},l)})})}if(typeof e=="boolean"){const d=e?I:R;return r.jsx("span",{className:s.boolean,role:"img","aria-label":String(e),children:r.jsx(d,{"aria-hidden":!0,size:18,color:e?"var(--bui-positive-fg-subdued)":"var(--bui-negative-fg-subdued)"})})}return i?r.jsx("code",{children:String(e)}):r.jsx(c,{as:"span",children:String(e)})}return r.jsx(w,{className:N(s.root,P),style:t.style,children:r.jsx("dl",{"aria-label":t["aria-label"],"aria-labelledby":t["aria-labelledby"],children:Object.entries(o).map(([e,a])=>{const i=j(e);return r.jsxs("div",{children:[r.jsx("dt",{className:s.title,hidden:!i,children:i&&_(i,!0)}),r.jsx("dd",{className:s.value,children:h(a)})]},e)})})})}A.__docgenInfo={description:`Displays key-value pairs with a tree for nested objects and arrays.

@public`,methods:[],displayName:"MetadataView",props:{data:{required:!0,tsType:{name:"object"},description:"One row per own enumerable string key. Values may include nested objects, arrays and React elements."},formatKey:{required:!1,tsType:{name:"signature",type:"function",raw:"(key: string) => string",signature:{arguments:[{type:{name:"string"},name:"key"}],return:{name:"string"}}},description:"Format keys at every level of the tree. Defaults to preserving each key."},className:{required:!1,tsType:{name:"string"},description:"Additional CSS class for the outer container."},style:{required:!1,tsType:{name:"CSSProperties"},description:"Inline styles for the outer container."},"aria-label":{required:!1,tsType:{name:"string"},description:"Accessible name when the view has no visible heading."},"aria-labelledby":{required:!1,tsType:{name:"string"},description:"IDs of elements that label the view."}}};const g=S.meta({title:"Backstage UI DevX/MetadataView",component:A,args:{data:{serviceName:"Orders",owner:r.jsx(D,{href:"/catalog/default/group/payments",children:"Payments"}),environments:[{name:"Production",ready:!0},{name:"Staging",ready:!1}]}},decorators:[t=>r.jsx(k,{children:r.jsx(t,{})})]}),p=g.story({}),u=g.story({args:{data:{"API name":"orders","API token":"******",Regions:["us-east","eu-west"]}}}),y=g.story({args:{data:{name:"orders",spec:{replicas:3,selector:{matchLabels:{app:"orders"}}}}}}),f=g.story({args:{data:{"API name":"Orders","Deployment environments":[{Name:"Production",Ready:!0},{Name:"Staging",Ready:!1}],"Resource configuration and runtime settings":{"App name":"orders",Limits:{CPU:1,Memory:"1Gi"},Ports:[80,443]},"Automatic retries enabled":!0,"Public access":!1}}});p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:"meta.story({})",...p.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    data: {
      'API name': 'orders',
      'API token': '******',
      Regions: ['us-east', 'eu-west']
    }
  }
})`,...u.input.parameters?.docs?.source}}};y.input.parameters={...y.input.parameters,docs:{...y.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    data: {
      name: 'orders',
      spec: {
        replicas: 3,
        selector: {
          matchLabels: {
            app: 'orders'
          }
        }
      }
    }
  }
})`,...y.input.parameters?.docs?.source}}};f.input.parameters={...f.input.parameters,docs:{...f.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    data: {
      'API name': 'Orders',
      'Deployment environments': [{
        Name: 'Production',
        Ready: true
      }, {
        Name: 'Staging',
        Ready: false
      }],
      'Resource configuration and runtime settings': {
        'App name': 'orders',
        Limits: {
          CPU: 1,
          Memory: '1Gi'
        },
        Ports: [80, 443]
      },
      'Automatic retries enabled': true,
      'Public access': false
    }
  }
})`,...f.input.parameters?.docs?.source}}};const se=["Default","Review","Kubernetes","Deployment"];export{p as Default,f as Deployment,y as Kubernetes,u as Review,se as __namedExportsOrder};
