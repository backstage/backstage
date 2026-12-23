import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-Czp0IO4u.js";import{T as y}from"./TestRouter-BrHAoYan.js";import{P as l}from"./PluginHeader-CjFfej5d.js";import{C as p}from"./Container-BGmClnPl.js";import{T as t}from"./Text-wgzpMlMS.js";import{B as j}from"./BUIProvider-CdJWhd0s.js";import"./preload-helper-PPVm8Dsz.js";import"./index-7g8LZ60G.js";import"./index-B4ewpTJW.js";import"./utils-CbZ_h1rv.js";import"./useObjectRef-DXxi5bBR.js";import"./useCollection-CsbaHecJ.js";import"./CollectionBuilder-DR00resc.js";import"./filterDOMProps-ZnuvTNwl.js";import"./openLink-Tes_WLqJ.js";import"./Hidden-CnT28KOj.js";import"./keyboard-CSQ3DPOz.js";import"./getMetaValue-Dt6yCD7g.js";import"./FocusScope-yZYvYDAE.js";import"./useEvent-A7SmS-55.js";import"./useFocusRing-DA2zG5Jq.js";import"./I18nProvider-BRg3Om4T.js";import"./usePress-5VLyKv4W.js";import"./textSelection-R1gNQ9Xd.js";import"./useControlledState-BSU4l54r.js";import"./Link-BW_gW9ZC.js";import"./useLink-COccMOIb.js";import"./useHover-C_LVEcsq.js";import"./useLocalizedStringFormatter-C9FnnIcl.js";import"./Button-De9ZQQ7g.js";import"./Label-DLAdbHi7.js";import"./useLabel-DWgpaGaQ.js";import"./useLabels-CpRbVLON.js";import"./number-BGtq3P2n.js";import"./useButton-BeGr9lto.js";import"./Menu-YSf0Kv3A.js";import"./Autocomplete-mhoi6l2P.js";import"./useLoadMoreSentinel-B4Tu-EAM.js";import"./Input-CFhq98jR.js";import"./ListBox-BwVJI69w.js";import"./SelectionIndicator-Dyw1YUL5.js";import"./Separator-DTgbjAmd.js";import"./Text-DXyEhtcs.js";import"./useListState-uyg4egyc.js";import"./Dialog-BLRiW_wC.js";import"./Heading-DDkpQ8XF.js";import"./useOverlayTriggerState-BYuA4xMY.js";import"./VisuallyHidden-DgIfpA7g.js";import"./animation-B6ssBlDN.js";import"./SearchField-DubEbJ8A.js";import"./FieldError-BcxZEjRU.js";import"./Form-BfB1zb3N.js";import"./useFormValidation-BYyOAb3y.js";import"./useTextField-BTz5W8lo.js";import"./useField-BXqBnHc2.js";import"./useFormReset-Dww6ZB3l.js";import"./Virtualizer-8RwweYKo.js";import"./useFilter-RCQ4BRha.js";import"./getNodeText-BMtGbvhX.js";import"./BUIRoutingProvider-BxNU4iAM.js";import"./Link-DB5Ux6Vm.js";import"./Tooltip-DT2e4Ir8.js";import"./useTooltipTriggerState-CkXnyrbY.js";import"./VisuallyHidden-Cqbz0zTA.js";import"./Tabs-kc6lM8VK.js";import"./useHasTabbableChild-DGHdJoNV.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
